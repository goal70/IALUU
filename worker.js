// ======================================================
// Cloudflare Worker — intermediario seguro entre tu web y Replicate
// ======================================================
//
// CONFIGURACIÓN NECESARIA (en el panel de Cloudflare, como "Secrets"):
//   REPLICATE_API_TOKEN  -> tu token de Replicate (replicate.com/account/api-tokens)
//   ACCESS_KEY            -> la clave que vos elijas para proteger tu web (debe
//                            coincidir con la que ingreses en index.html)
//
// MODELO USADO: drawhisper/illustrious-xl
// Si el modelo saca una versión nueva, actualizá MODEL_VERSION abajo
// (lo ves en https://replicate.com/drawhisper/illustrious-xl/versions)
// ======================================================

const MODEL_VERSION = "574a982d1fe9dd03c05273954aca840157f8744177569eddaa978e789a49c4c5";

// Dominio desde el que se permite llamar a este Worker (tu GitHub Pages)
// Reemplazá por tu dominio real, ej: "https://tuusuario.github.io"
const ALLOWED_ORIGIN = "*"; // "*" = cualquiera; para más seguridad poné tu dominio exacto

export default {
  async fetch(request, env) {
    // Preflight CORS
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    if (request.method !== "POST") {
      return new Response("Método no permitido", { status: 405, headers: corsHeaders() });
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return new Response("JSON inválido", { status: 400, headers: corsHeaders() });
    }

    // Validación de la clave de acceso
    if (!env.ACCESS_KEY || body.accessKey !== env.ACCESS_KEY) {
      return new Response("No autorizado", { status: 401, headers: corsHeaders() });
    }

    if (!body.prompt) {
      return new Response("Falta el prompt", { status: 400, headers: corsHeaders() });
    }

    // Armamos el input para Replicate
    const input = {
      prompt: body.prompt,
      negative_prompt: body.negative_prompt || "",
      num_outputs: Math.min(Math.max(parseInt(body.num_outputs) || 1, 1), 4),
      aspect_ratio: body.aspect_ratio || "1:1",
      num_inference_steps: Math.min(Math.max(parseInt(body.num_inference_steps) || 28, 1), 50)
    };

    if (body.lora_weights) {
      input.lora_weights = body.lora_weights;
      input.lora_scale = typeof body.lora_scale === "number" ? body.lora_scale : 1;
    }
    if (body.image) {
      input.image = body.image; // data URI base64
    }

    try {
      // 1. Creamos la predicción
      const createRes = await fetch("https://api.replicate.com/v1/predictions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.REPLICATE_API_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ version: MODEL_VERSION, input })
      });

      if (!createRes.ok) {
        const errText = await createRes.text();
        return new Response(`Error creando predicción: ${errText}`, { status: 502, headers: corsHeaders() });
      }

      let prediction = await createRes.json();

      // 2. Polling hasta que termine (máximo ~90 segundos)
      const start = Date.now();
      while (
        prediction.status !== "succeeded" &&
        prediction.status !== "failed" &&
        prediction.status !== "canceled" &&
        Date.now() - start < 90000
      ) {
        await new Promise(r => setTimeout(r, 1500));
        const pollRes = await fetch(`https://api.replicate.com/v1/predictions/${prediction.id}`, {
          headers: { "Authorization": `Bearer ${env.REPLICATE_API_TOKEN}` }
        });
        prediction = await pollRes.json();
      }

      if (prediction.status !== "succeeded") {
        return new Response(
          `La generación no terminó bien (estado: ${prediction.status}). ${prediction.error || ""}`,
          { status: 500, headers: corsHeaders() }
        );
      }

      return new Response(JSON.stringify({ output: prediction.output }), {
        status: 200,
        headers: { ...corsHeaders(), "Content-Type": "application/json" }
      });

    } catch (err) {
      return new Response("Error interno: " + err.message, { status: 500, headers: corsHeaders() });
    }
  }
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}

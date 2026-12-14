
export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      return Response.json(
        { error: "Workers AI binding named AI is missing. Check Cloudflare Settings > Bindings." },
        { status: 500 }
      );
    }

    const form = await request.formData();
    const file = form.get("image");

    if (!file || typeof file.arrayBuffer !== "function") {
      return Response.json(
        { error: "Please upload a palm photo." },
        { status: 400 }
      );
    }

    if (!file.type || !file.type.startsWith("image/")) {
      return Response.json(
        { error: "The uploaded file is not an image." },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return Response.json(
        { error: "Please upload an image smaller than 5 MB." },
        { status: 400 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());

    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }

    const imageBase64 =
      `data:${file.type};base64,${btoa(binary)}`;

    const messages = [
      {
        role: "system",
        content: "You are PALM LAB, a careful and honest traditional palmistry interpreter. Never invent features that are not visible. Palmistry is for entertainment and cultural interest, not scientific prediction."
      },
      {
        role: "user",
        content: "Examine this palm photograph. First describe the visible palm features and image quality. Then provide a detailed traditional palmistry interpretation of the heart line, head line, life line, and fate line only where visible. Explain what traditional palmistry associates with these features. If a line is unclear, say so. Never predict death, disease, medical conditions, or guaranteed future events. Use elegant headings and warm, clear language. Include a brief reminder that palmistry is not scientifically proven."
      }
    ];

    const result = await env.AI.run(
      "@cf/meta/llama-3.2-11b-vision-instruct",
      {
        messages,
        image: imageBase64,
        max_tokens: 1000
      }
    );

    const reading = result?.response;

    if (!reading) {
      return Response.json(
        {
          error: "The AI model returned no reading.",
          details: JSON.stringify(result)
        },
        { status: 502 }
      );
    }

    return Response.json({
      success: true,
      reading
    });

  } catch (error) {
    return Response.json(
      {
        error: error?.message || String(error),
        details: "Check the Workers AI model and account settings if this continues."
      },
      { status: 500 }
    );
  }
}

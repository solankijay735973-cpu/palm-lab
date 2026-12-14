
export async function onRequestPost({ request, env }) {
  const MODEL = "@cf/meta/llama-3.2-11b-vision-instruct";

  try {
    if (!env.AI) {
      throw new Error("Workers AI binding AI is missing.");
    }

    const form = await request.formData();
    const file = form.get("image");

    if (!file || typeof file.arrayBuffer !== "function") {
      throw new Error("Please upload a palm photo.");
    }

    if (!file.type?.startsWith("image/")) {
      throw new Error("The uploaded file must be an image.");
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Please upload an image smaller than 5 MB.");
    }

    // Submit the required license agreement prompt.
    await env.AI.run(MODEL, {
      prompt: "agree"
    });

    // Prepare the palm photograph.
    const image = Array.from(
      new Uint8Array(await file.arrayBuffer())
    );

    // Analyse the palm.
    const result = await env.AI.run(MODEL, {
      prompt: `You are PALM LAB, a careful traditional palmistry interpreter.

Examine this palm photograph.

First describe only features you can actually see, including image quality and visible creases.

Then provide a detailed traditional palmistry interpretation of:
1. Heart line
2. Head line
3. Life line
4. Fate line, only if visible
5. Overall traditional interpretation

Never invent lines or claim certainty. If a line is unclear, say so.
Never predict death, disease, medical conditions, or guaranteed future events.
Explain that palmistry is a cultural entertainment tradition and is not scientifically proven.

Write a warm, detailed premium report with clear headings.`,
      image,
      max_tokens: 1000
    });

    const reading = result?.response;

    if (!reading) {
      throw new Error("The AI returned an empty reading.");
    }

    return Response.json({
      success: true,
      reading
    });

  } catch (error) {
    return Response.json({
      success: false,
      error: error?.message || String(error)
    }, { status: 500 });
  }
}

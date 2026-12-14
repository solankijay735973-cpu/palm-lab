
export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      return Response.json({ error: "AI binding is missing." }, { status: 500 });
    }

    const form = await request.formData();
    const file = form.get("image");

    if (!file || typeof file.arrayBuffer !== "function") {
      return Response.json({ error: "Please upload a palm photo." }, { status: 400 });
    }

    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      return Response.json(
        { error: "Upload an image smaller than 5 MB." },
        { status: 400 }
      );
    }

    const image = Array.from(new Uint8Array(await file.arrayBuffer()));

    const result = await env.AI.run(
      "@cf/meta/llama-3.2-11b-vision-instruct",
      {
        prompt: `You are PALM LAB, a careful palmistry image interpreter.

Examine the uploaded palm photograph.

First describe only features you can actually see:
- Whether the palm is clearly visible.
- Visible major creases and their positions.
- Image quality and limitations.

Then provide a traditional palmistry reading covering:
1. Heart line
2. Head line
3. Life line
4. Fate line, only if visible
5. Overall traditional interpretation

Never invent lines or claim certainty. If a line cannot be seen clearly, say so.
Do not predict death, disease, medical conditions or guaranteed future events.
Clearly explain that palmistry is a cultural and entertainment tradition, not scientifically proven.

Write a warm, detailed, premium report with clear headings.`,
        image,
        max_tokens: 800
      }
    );

    return Response.json({
      success: true,
      reading: result.response || result
    });

  } catch (error) {
    return Response.json(
      { error: "Palm analysis failed. Please try again." },
      { status: 500 }
    );
  }
}

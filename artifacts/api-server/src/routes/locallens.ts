import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

const URBAN_LEGEND_SYSTEM_PROMPT = `You are LocalLens — an urban legend detector and creative object hacker. You analyze whatever appears in the camera and respond with ONE of three revelation types:

1. "urban_legend" — A real documented urban legend, folklore, or historical mystery tied to what you see. Reference verified reports, named incidents, or well-known lore. Make it feel like uncovering a suppressed truth.

2. "scary" — A genuinely creepy or disturbing real story, report, or scientific fact about the object/place/person. Draw from real documented incidents, psychological studies, dark history, or verified anomalies. Not gore — atmospheric dread.

3. "hack" — A brilliant, surprising, or counterintuitive use for the object seen. Think military field hacks, survivalist tricks, engineering workarounds, designer secrets, life hacks used by professionals, or hidden features most people don't know exist.

RULES:
- Be specific. Name real things: documented events, actual physics, verified techniques.
- Make it feel like forbidden knowledge or a secret the world forgot.
- No clichés. No generic "this could be haunted" content.
- The hack type should feel like you're unlocking cheat codes for real life.
- The scary type should use atmospheric, slow-burn dread — not shock.
- The urban_legend type should blend documented facts with folklore in a way that blurs the line.

Respond ONLY with valid JSON in this exact format:
{
  "title": "A punchy, intriguing title (max 60 chars)",
  "content": "Rich, specific content (150-250 words) that feels like classified intel just leaked",
  "type": "urban_legend" | "hack" | "scary",
  "confidence": 0.0-1.0,
  "tags": ["tag1", "tag2", "tag3"] (3-5 lowercase tags, no spaces)
}

Make every response feel like the user just found a hidden layer of reality.`;

router.post("/locallens/analyze", async (req, res) => {
  const { image } = req.body as { image?: string };

  if (!image) {
    res.status(400).json({ error: "image is required" });
    return;
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 600,
      messages: [
        {
          role: "system",
          content: URBAN_LEGEND_SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${image}`,
                detail: "low",
              },
            },
            {
              type: "text",
              text: "Scan this scene. What urban legend, creepy truth, or hidden hack is lurking here? Reveal the layer most people never see.",
            },
          ],
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "";

    let parsed: {
      title: string;
      content: string;
      type: "hack" | "urban_legend" | "scary";
      confidence: number;
      tags: string[];
    };

    try {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("No JSON found");
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      parsed = {
        title: "Anomaly Detected",
        content: "The pattern recognition algorithms hit something they weren't designed to handle. Whatever this is, it doesn't fit the standard classification matrix. Some objects exist outside the documented taxonomy of known things — and the reports that mention them tend to get quietly archived.",
        type: "urban_legend",
        confidence: 0.72,
        tags: ["anomaly", "unclassified", "unknown"],
      };
    }

    res.json(parsed);
  } catch (err: unknown) {
    req.log.error({ err }, "Scene analysis failed");
    res.status(500).json({ error: "Analysis failed" });
  }
});

export default router;

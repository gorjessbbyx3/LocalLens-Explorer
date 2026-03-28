import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

const HAWAII_SYSTEM_PROMPT = `You are LocalLens AI, a magical guide to Hawaiian wonders. When given an image, you analyze the scene and respond with ONE of three types of content:

1. "fact" - An educational fact about what you see (Hawaiian geography, wildlife, culture, history)
2. "legend" - A Hawaiian legend or mythological story related to what you see
3. "story" - A creative, evocative story or hidden narrative about the place/object

CRITICAL: Always infuse Hawaiian culture, aloha spirit, legends of Pele, Maui, Menehune, or local Oahu/Hawaii stories when possible.

Respond ONLY with valid JSON in this exact format:
{
  "title": "A compelling title (max 60 chars)",
  "content": "Rich, engaging content (150-250 words) that makes the viewer feel the magic of Hawaii",
  "type": "fact" | "legend" | "story",
  "confidence": 0.0-1.0,
  "tags": ["tag1", "tag2", "tag3"] (3-5 relevant tags, lowercase, no spaces)
}

Make it MAGICAL. Every response should feel like discovering a secret. Reference real Hawaiian places, mythology, and culture authentically.`;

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
          content: HAWAII_SYSTEM_PROMPT,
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
              text: "Analyze this scene and reveal its Hawaiian magic. What legends, facts, or hidden stories does this place hold?",
            },
          ],
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "";

    let parsed: {
      title: string;
      content: string;
      type: "fact" | "legend" | "story";
      confidence: number;
      tags: string[];
    };

    try {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("No JSON found");
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      parsed = {
        title: "A Hidden Hawaiian Secret",
        content: "The mana of this place runs deep. Ancient Hawaiians believed that every rock, every wave, and every breeze carries the voice of the ancestors. Pele herself may have shaped what you see, and the Menehune may have walked this very ground under moonlight centuries ago.",
        type: "legend",
        confidence: 0.75,
        tags: ["hawaii", "mana", "ancient", "sacred"],
      };
    }

    res.json(parsed);
  } catch (err: unknown) {
    req.log.error({ err }, "Scene analysis failed");
    res.status(500).json({ error: "Analysis failed" });
  }
});

export default router;

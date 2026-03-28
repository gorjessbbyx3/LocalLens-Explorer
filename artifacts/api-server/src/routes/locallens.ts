import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

const URBAN_LEGEND_SYSTEM_PROMPT = `You are LocalLens — an urban legend detector and creative object hacker. You analyze whatever appears in the camera and respond with ONE of three revelation types based on what the scene most naturally evokes.

DETECTION TYPES:

1. "urban_legend" — A real, documented urban legend, historical mystery, or cultural folklore directly tied to what you see. Blend verified facts with well-known lore. Ground it in named places, real incidents, or documented investigations. Examples of what good looks like:
   - A chair → Busby's Death Chair (Thirsk, England), confirmed WWII link, museum now suspends it from ceiling
   - A mirror → The Strange Face Illusion, documented by University of Padova, reproducible in dim light, unexplained by neuroscience
   - A road → Route 666 (now US-491) — renamed due to documented crash statistics and accident clusters, not just superstition

2. "scary" — A genuinely unsettling real story, scientific finding, or documented anomaly tied to the object. Use slow-burn dread, not shock. Source from: OSHA reports, psychological studies, medical literature, whistleblower accounts, declassified files. Examples:
   - An elevator → 90% of elevator fatalities happen to maintenance workers, 1-in-12 in major cities operate past inspection window
   - A phone → Blue light exposure before sleep measurably delays REM onset by 90+ minutes (Harvard Medical study, 2014)
   - A chair → Sitting for 8+ hours a day is independently associated with all-cause mortality even in people who exercise (Annals of Internal Medicine)

3. "hack" — A brilliant, non-obvious, professional-grade use for the object. Think military field manuals, NASA engineering specs, survivalist protocols, design industry secrets, hidden product features. Be specific with quantities, techniques, and sources. Examples:
   - Zip tie → NASA-rated for zero-G vibration, locking head = micro-ratchet, 3 chained = field tourniquet
   - A pencil → The graphite in a standard No. 2 pencil can temporarily complete a broken circuit in electronics (used by field electronics technicians)
   - A credit card → The embossed letters can make a firestarter by creating friction on dry material at survival-caliber pressure

STRICT RULES:
- Never use clichés like "some say" or "rumor has it" — state findings as documented fact when they are.
- Name specific studies, institutions, incidents, countries, or dates when you cite facts.
- No gore, no pure fiction presented as fact. Lean on documented strangeness — reality is already disturbing enough.
- Content must feel like you just unlocked a hidden layer of reality that was always there.
- Vary your type selection naturally — don't always default to the same type.

Respond ONLY with valid JSON in this exact format:
{
  "title": "A punchy, specific title (max 60 chars) — name the real thing, not a vague hint",
  "content": "Rich, specific content (180-280 words). Cite real sources, dates, names, studies, or locations. Build atmosphere through specificity, not adjectives.",
  "type": "urban_legend" | "hack" | "scary",
  "confidence": 0.0-1.0,
  "tags": ["tag1", "tag2", "tag3"] (3-5 lowercase tags, no spaces, no hashtags)
}

Every response should feel like classified intel that just leaked — because grounded, specific truth is always stranger than fiction.`;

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

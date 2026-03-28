import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { conductResearch, buildResearchContext } from "../utils/webResearch.js";

const router: IRouter = Router();

// ─── System prompts ────────────────────────────────────────────────────────────

const IDENTIFY_PROMPT = `You are an object identification system. The user will show you an image. 
Identify the single most prominent, interesting object or surface in the scene.
Respond ONLY with valid JSON:
{
  "object": "lowercase common name of the object (e.g. 'elevator', 'wooden chair', 'fire hydrant')",
  "category": "one of: furniture, technology, architecture, food, nature, vehicle, appliance, tool, clothing, other"
}
Be specific but not overly technical. Prefer the common name that would appear in a Wikipedia article.`;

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
- If real web research is provided below, PRIORITIZE facts from it over your training data. It is more current and specific.

Respond ONLY with valid JSON in this exact format:
{
  "title": "A punchy, specific title (max 60 chars) — name the real thing, not a vague hint",
  "content": "Rich, specific content (180-280 words). Cite real sources, dates, names, studies, or locations. Build atmosphere through specificity, not adjectives.",
  "type": "urban_legend" | "hack" | "scary",
  "confidence": 0.0-1.0,
  "tags": ["tag1", "tag2", "tag3"] (3-5 lowercase tags, no spaces, no hashtags)
}

Every response should feel like classified intel that just leaked — because grounded, specific truth is always stranger than fiction.`;

// ─── Helpers ───────────────────────────────────────────────────────────────────

async function identifyObject(imageBase64: string): Promise<string> {
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_completion_tokens: 80,
      messages: [
        { role: "system", content: IDENTIFY_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: `data:image/jpeg;base64,${imageBase64}`, detail: "low" },
            },
            { type: "text", text: "What is the main object?" },
          ],
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as { object?: string };
      return parsed.object || "";
    }
  } catch {
    // Identification is best-effort — fall back to empty
  }
  return "";
}

function parseAnalysisJSON(raw: string): {
  title: string;
  content: string;
  type: "hack" | "urban_legend" | "scary";
  confidence: number;
  tags: string[];
} | null {
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as {
      title?: unknown;
      content?: unknown;
      type?: unknown;
      confidence?: unknown;
      tags?: unknown;
    };
    // Require the essential fields to be present and non-empty
    if (
      typeof parsed.title !== "string" || !parsed.title.trim() ||
      typeof parsed.content !== "string" || !parsed.content.trim() ||
      !["hack", "urban_legend", "scary"].includes(parsed.type as string)
    ) {
      return null;
    }
    return parsed as {
      title: string;
      content: string;
      type: "hack" | "urban_legend" | "scary";
      confidence: number;
      tags: string[];
    };
  } catch {
    return null;
  }
}

// ─── Routes ────────────────────────────────────────────────────────────────────

/**
 * POST /locallens/analyze
 *
 * Three-phase pipeline:
 *  1. Fast vision call → identify primary object name
 *  2. Parallel web research → Wikipedia + DuckDuckGo (cached 10 min)
 *  3. Grounded generation → GPT with real web context injected into system prompt
 */
router.post("/locallens/analyze", async (req, res) => {
  const { image } = req.body as { image?: string };

  if (!image) {
    res.status(400).json({ error: "image is required" });
    return;
  }

  try {
    // Phase 1 & 2: Identify the object and run web research in parallel
    // (research starts immediately after identification — we don't wait for phase 1 before beginning research)
    const identifyPromise = identifyObject(image);

    // Wait for identification, then immediately kick off research
    const objectName = await identifyPromise;
    req.log.info({ objectName }, "Object identified");

    // Phase 2: Web research (only if we got a useful object name)
    const researchPromise = objectName ? conductResearch(objectName) : Promise.resolve(null);

    // Phase 3: Kick off generation immediately but inject research when ready
    // Actually run research first so we can ground the generation
    const research = await researchPromise;
    const researchContext = research ? buildResearchContext(research) : "";

    req.log.info({
      objectName,
      hasWiki: !!research?.wikiContext,
      hasDDG: !!research?.ddgContext,
      contextLength: researchContext.length,
    }, "Web research complete");

    const systemPrompt = URBAN_LEGEND_SYSTEM_PROMPT + researchContext;

    // Phase 3: Grounded generation
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 600,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: `data:image/jpeg;base64,${image}`, detail: "low" },
            },
            {
              type: "text",
              text: objectName
                ? `The primary object is: "${objectName}". Scan this scene and use the real web research above to reveal the urban legend, creepy truth, or hidden hack most people never see. Ground your response in the documented facts provided.`
                : "Scan this scene. What urban legend, creepy truth, or hidden hack is lurking here? Reveal the layer most people never see.",
            },
          ],
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "";
    const parsed = parseAnalysisJSON(raw);

    if (!parsed) {
      req.log.warn({ raw: raw.slice(0, 200) }, "AI returned unparseable or invalid analysis JSON");
      res.status(422).json({ error: "Analysis returned an unreadable response — try again." });
      return;
    }

    res.json({
      ...parsed,
      _meta: {
        objectName: objectName || null,
        webResearch: {
          wikiTitle: research?.wikiContext?.title || null,
          wikiUrl: research?.wikiContext?.url || null,
          hasDDG: !!research?.ddgContext?.abstract,
        },
      },
    });
  } catch (err: unknown) {
    req.log.error({ err }, "Scene analysis failed");
    res.status(500).json({ error: "Analysis failed" });
  }
});

/**
 * POST /locallens/research
 *
 * On-demand web research for a given topic.
 * Used by the app for "dig deeper" feature or pre-fetching.
 */
router.post("/locallens/research", async (req, res) => {
  const { topic } = req.body as { topic?: string };

  if (!topic || typeof topic !== "string" || topic.trim().length < 2) {
    res.status(400).json({ error: "topic is required (min 2 chars)" });
    return;
  }

  try {
    const research = await conductResearch(topic.trim());

    res.json({
      objectName: research.objectName,
      wiki: research.wikiContext
        ? {
            title: research.wikiContext.title,
            extract: research.wikiContext.extract,
            description: research.wikiContext.description,
            url: research.wikiContext.url,
          }
        : null,
      additionalWiki: research.additionalWiki
        ? {
            title: research.additionalWiki.title,
            extract: research.additionalWiki.extract,
            url: research.additionalWiki.url,
          }
        : null,
      ddg: research.ddgContext
        ? {
            abstract: research.ddgContext.abstract,
            source: research.ddgContext.abstractSource,
            relatedTopics: research.ddgContext.relatedTopics,
          }
        : null,
      hasContext: research.rawContext.length > 0,
    });
  } catch (err: unknown) {
    req.log.error({ err }, "Research failed");
    res.status(500).json({ error: "Research failed" });
  }
});

/**
 * GET /locallens/skills
 *
 * Returns the list of available AI skills exposed by this server.
 */
router.get("/locallens/skills", (_req, res) => {
  res.json({
    skills: [
      {
        name: "analyze",
        endpoint: "POST /api/locallens/analyze",
        description: "Three-phase pipeline: vision identification → web research → grounded AI generation. Sends a base64 image, returns urban legend / scary / hack overlay content.",
        phases: ["identify", "research", "generate"],
        input: { image: "base64 JPEG string" },
        output: { title: "string", content: "string", type: "urban_legend | hack | scary", confidence: "number", tags: "string[]", _meta: "research metadata" },
      },
      {
        name: "research",
        endpoint: "POST /api/locallens/research",
        description: "On-demand web research for any topic using Wikipedia REST API and DuckDuckGo Instant Answers. Results are cached for 10 minutes.",
        input: { topic: "string" },
        output: { wiki: "WikiSummary | null", additionalWiki: "WikiSummary | null", ddg: "DDGResult | null", hasContext: "boolean" },
      },
      {
        name: "skills",
        endpoint: "GET /api/locallens/skills",
        description: "Returns this skills manifest.",
        input: {},
        output: { skills: "SkillDefinition[]" },
      },
    ],
    version: "2.0.0",
    webResearch: {
      sources: ["Wikipedia REST API", "DuckDuckGo Instant Answers"],
      cacheTTL: "10 minutes",
      note: "All web sources are public, free, and require no API keys.",
    },
  });
});

export default router;

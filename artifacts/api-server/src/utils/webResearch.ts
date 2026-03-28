/**
 * Web research utilities for LocalLens.
 * Sources: Wikipedia API (action=query, free, generous rate limits) + DuckDuckGo Instant Answers.
 * Requires User-Agent header for Wikipedia as per their policy.
 */

const WIKI_API = "https://en.wikipedia.org/w/api.php";
const DDG_API = "https://api.duckduckgo.com";
const USER_AGENT = "LocalLens/2.0 (locallens-ar-app; web-research-bot)";
const TIMEOUT_MS = 5000;

export interface WikiSummary {
  title: string;
  extract: string;
  description?: string;
  url: string;
}

export interface DDGResult {
  abstract: string;
  abstractSource: string;
  relatedTopics: string[];
}

export interface ResearchResult {
  objectName: string;
  wikiContext: WikiSummary | null;
  additionalWiki: WikiSummary | null;
  ddgContext: DDGResult | null;
  rawContext: string;
}

// ─── In-memory cache ──────────────────────────────────────────────────────────

const researchCache = new Map<string, { result: ResearchResult; ts: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function getCached(key: string): ResearchResult | null {
  const entry = researchCache.get(key.toLowerCase());
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    researchCache.delete(key.toLowerCase());
    return null;
  }
  return entry.result;
}

function setCache(key: string, result: ResearchResult): void {
  // Keep cache bounded
  if (researchCache.size > 200) {
    const firstKey = researchCache.keys().next().value;
    if (firstKey) researchCache.delete(firstKey);
  }
  researchCache.set(key.toLowerCase(), { result, ts: Date.now() });
}

// ─── Wikipedia ────────────────────────────────────────────────────────────────

/**
 * Two-step: search for best article title, then fetch its intro extract.
 * Uses action=query (not the REST summary API) to avoid 429 rate limiting.
 */
async function fetchWikiSummary(query: string): Promise<WikiSummary | null> {
  try {
    // Step 1: Find the best matching article title
    const searchUrl =
      `${WIKI_API}?action=opensearch&search=${encodeURIComponent(query)}&limit=3&format=json&origin=*`;
    const searchRes = await fetch(searchUrl, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!searchRes.ok) return null;

    const [, titles, , urls] = (await searchRes.json()) as [
      string,
      string[],
      string[],
      string[],
    ];
    if (!titles?.length) return null;

    const bestTitle = titles[0];
    const bestUrl = urls?.[0] || `https://en.wikipedia.org/wiki/${encodeURIComponent(bestTitle)}`;

    // Step 2: Fetch intro extract via action=query (much more generous rate limits than REST)
    const queryUrl =
      `${WIKI_API}?action=query&prop=extracts|description&exintro=true&explaintext=true` +
      `&titles=${encodeURIComponent(bestTitle)}&format=json&origin=*`;
    const queryRes = await fetch(queryUrl, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!queryRes.ok) return null;

    const data = await queryRes.json() as {
      query?: { pages?: Record<string, { title: string; extract?: string; description?: string }> };
    };
    const pages = Object.values(data.query?.pages ?? {});
    if (!pages.length) return null;

    const page = pages[0];
    const extract = (page.extract || "").slice(0, 900);
    if (!extract) return null;

    return {
      title: page.title,
      extract,
      description: page.description,
      url: bestUrl,
    };
  } catch {
    return null;
  }
}

// ─── DuckDuckGo ───────────────────────────────────────────────────────────────

async function fetchDDGInstant(query: string): Promise<DDGResult | null> {
  try {
    const url =
      `${DDG_API}/?q=${encodeURIComponent(query)}&format=json&no_redirect=1&no_html=1&skip_disambig=1`;
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const data = await res.json() as {
      Abstract?: string;
      AbstractSource?: string;
      RelatedTopics?: Array<{ Text?: string }>;
    };

    const abstract = (data.Abstract || "").slice(0, 500);
    const related = (data.RelatedTopics || [])
      .slice(0, 5)
      .map((t) => t.Text || "")
      .filter(Boolean);

    if (!abstract && !related.length) return null;

    return {
      abstract,
      abstractSource: data.AbstractSource || "",
      relatedTopics: related,
    };
  } catch {
    return null;
  }
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Run parallel Wikipedia + DuckDuckGo research for an object name.
 * Results cached per object name for 10 minutes.
 */
export async function conductResearch(objectName: string): Promise<ResearchResult> {
  const cached = getCached(objectName);
  if (cached) return cached;

  const [wikiContext, additionalWiki, ddgContext] = await Promise.all([
    fetchWikiSummary(objectName),
    fetchWikiSummary(`${objectName} history legend mystery`),
    fetchDDGInstant(`${objectName} facts history urban legend`),
  ]);

  // Build a rich plain-text context block to inject into the AI prompt
  const parts: string[] = [];

  if (wikiContext?.extract) {
    parts.push(`WIKIPEDIA — ${wikiContext.title}:\n${wikiContext.extract}`);
  }

  if (additionalWiki?.extract && additionalWiki.title !== wikiContext?.title) {
    parts.push(`WIKIPEDIA (history/legend context) — ${additionalWiki.title}:\n${additionalWiki.extract}`);
  }

  if (ddgContext?.abstract) {
    parts.push(`WEB INSTANT ANSWER — ${ddgContext.abstractSource}:\n${ddgContext.abstract}`);
  }

  if (ddgContext?.relatedTopics?.length) {
    parts.push(`RELATED FINDINGS:\n${ddgContext.relatedTopics.join("\n")}`);
  }

  const rawContext = parts.join("\n\n").trim();

  const result: ResearchResult = {
    objectName,
    wikiContext,
    additionalWiki,
    ddgContext,
    rawContext,
  };

  setCache(objectName, result);
  return result;
}

/**
 * Format the research result as an injected context block for the AI system prompt.
 */
export function buildResearchContext(result: ResearchResult): string {
  if (!result.rawContext) return "";
  return (
    `\n\n--- REAL WEB RESEARCH (use this to ground your response in verified facts) ---\n` +
    result.rawContext +
    `\n--- END RESEARCH ---`
  );
}

import type { Context } from "@netlify/functions";
import * as cheerio from "cheerio";

// ─── Stop words ───
const STOP_WORDS = new Set([
  "i","me","my","myself","we","our","ours","ourselves","you","your","yours",
  "yourself","yourselves","he","him","his","himself","she","her","hers",
  "herself","it","its","itself","they","them","their","theirs","themselves",
  "what","which","who","whom","this","that","these","those","am","is","are",
  "was","were","be","been","being","have","has","had","having","do","does",
  "did","doing","a","an","the","and","but","if","or","because","as","until",
  "while","of","at","by","for","with","about","against","between","through",
  "during","before","after","above","below","to","from","up","down","in",
  "out","on","off","over","under","again","further","then","once","here",
  "there","when","where","why","how","all","both","each","few","more","most",
  "other","some","such","no","nor","not","only","own","same","so","than",
  "too","very","s","t","can","will","just","don","should","now","d","ll",
  "m","o","re","ve","y","ain","aren","couldn","didn","doesn","hadn","hasn",
  "haven","isn","ma","mightn","mustn","needn","shan","shouldn","wasn",
  "weren","won","wouldn",
  // Extra stop words (matching the Python backend)
  "said","says","also","would","could","one","two","three","new","like",
  "get","make","us","year","years","time","people","way","just","use",
  "used","using","will","even","many","much","still","well","back","first",
  "last","since","may","today","yesterday","going","take","know","see",
]);

const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/604.1",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  DNT: "1",
  Connection: "keep-alive",
  "Upgrade-Insecure-Requests": "1",
  "Cache-Control": "max-age=0",
};

// ─── Scraper ───
function extractPageInfo(html: string): { text: string; title: string } | null {
  const $ = cheerio.load(html);

  // Extract title
  const title =
    $("h1").first().text().trim() || $("title").first().text().trim() || "";

  // Remove non-content elements
  $(
    "script,style,header,footer,nav,aside,form,iframe,noscript"
  ).remove();

  // Try content selectors
  let mainText = "";
  for (const sel of [
    "article",
    "main",
    ".article-body",
    ".post-content",
    ".entry-content",
  ]) {
    const node = $(sel).first();
    if (node.length) {
      mainText = node.text().replace(/\s+/g, " ").trim();
      if (mainText.length > 400) break;
    }
  }

  // Fallback to all paragraphs
  if (mainText.length < 400) {
    mainText = $("p")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get()
      .join(" ");
  }

  if (mainText.length > 300) {
    return { text: mainText, title };
  }
  return null;
}

async function fetchArticle(
  url: string
): Promise<{ text: string; title: string }> {
  const resp = await fetch(url, {
    headers: BROWSER_HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });

  if (!resp.ok) {
    throw new Error(`Failed to fetch article (HTTP ${resp.status})`);
  }

  const html = await resp.text();
  const result = extractPageInfo(html);

  if (!result) {
    throw new Error(
      "We couldn't reach the content of this article. It might be protected by a paywall or a bot-shield."
    );
  }
  return result;
}

// ─── TF-IDF keyword extraction ───
function cleanText(text: string): string {
  let t = text.replace(/http\S+/g, "");
  t = t.replace(/[^a-zA-Z\s]/g, " ");
  t = t.replace(/\s+/g, " ");
  return t.toLowerCase().trim();
}

function extractKeywords(
  text: string,
  topN: number = 60
): { word: string; weight: number }[] {
  const cleaned = cleanText(text);
  const words = cleaned.split(" ").filter((w) => w.length >= 3);

  if (words.length < 10) return [];

  // Build term frequency map
  const tf: Record<string, number> = {};
  let totalTerms = 0;

  for (const w of words) {
    if (STOP_WORDS.has(w)) continue;
    tf[w] = (tf[w] || 0) + 1;
    totalTerms++;
  }

  if (totalTerms === 0) return [];

  // Since we have a single document, IDF doesn't differentiate terms.
  // Use TF with sub-linear scaling (1 + log(tf)) similar to sklearn.
  const scored: { word: string; weight: number }[] = [];
  for (const [word, count] of Object.entries(tf)) {
    scored.push({ word, weight: 1 + Math.log(count) });
  }

  // Also handle bigrams for better keyword quality
  const filteredWords = words.filter((w) => !STOP_WORDS.has(w));
  const bigramTf: Record<string, number> = {};
  for (let i = 0; i < filteredWords.length - 1; i++) {
    const bigram = `${filteredWords[i]} ${filteredWords[i + 1]}`;
    bigramTf[bigram] = (bigramTf[bigram] || 0) + 1;
  }
  for (const [bigram, count] of Object.entries(bigramTf)) {
    if (count >= 2) {
      scored.push({ word: bigram, weight: 1 + Math.log(count) });
    }
  }

  // Sort descending
  scored.sort((a, b) => b.weight - a.weight);

  // Take top N
  const top = scored.slice(0, topN);

  // Normalize weights to [0, 1]
  if (top.length > 0) {
    const maxW = top[0].weight;
    for (const item of top) {
      item.weight = Math.round((item.weight / maxW) * 10000) / 10000;
    }
  }

  return top;
}

// ─── Handler ───
export default async (req: Request, _context: Context) => {
  // Only accept POST
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ detail: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const url: string = (body.url || "").trim();

    if (!url.startsWith("http")) {
      return new Response(
        JSON.stringify({
          detail: "Please provide a valid URL starting with http/https.",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const article = await fetchArticle(url);
    const keywords = extractKeywords(article.text);

    if (!keywords.length) {
      return new Response(
        JSON.stringify({
          detail:
            "We couldn't find enough unique topics in this article.",
        }),
        { status: 422, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        words: keywords,
        article_url: url,
        title: article.title || "Untitled Article",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Something went wrong";
    return new Response(JSON.stringify({ detail: message }), {
      status: 422,
      headers: { "Content-Type": "application/json" },
    });
  }
};

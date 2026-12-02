// Fetches Inter Regular (400) and Bold (700) from Google Fonts for use with
// @vercel/og's ImageResponse. Without explicit fonts, satori silently fails
// mid-stream on the edge runtime — the response gets HTTP 200 + image/png +
// 0-byte body, which is the bug we're fixing here.

export type OgFont = {
  name: "Inter" | NotoOgFontFamily;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: "normal";
};

type NotoOgFontFamily = "Noto Sans JP" | "Noto Sans KR" | "Noto Sans TC";
type OgFontOptions = { jpSubset?: string } | { text: string; locale?: string };

const CJK_TEXT = /\p{scx=Hira}|\p{scx=Kana}|\p{scx=Han}|[\u3000\uFF00-\uFFEF]/u;
const HANGUL_TEXT = /\p{sc=Hang}/u;
const BOPOMOFO_TEXT = /\p{sc=Bopo}/u;

export function selectNotoOgFont(text: string, locale?: string): NotoOgFontFamily | undefined {
  const hasHangul = HANGUL_TEXT.test(text);
  const hasBopomofo = BOPOMOFO_TEXT.test(text);
  if (!hasHangul && !hasBopomofo && !CJK_TEXT.test(text)) return undefined;

  const language = locale?.toLowerCase();
  if (language === "zh-tw") return "Noto Sans TC";
  if (language === "ko" || language === "ko-kr" || hasHangul) return "Noto Sans KR";
  if (hasBopomofo) return "Noto Sans TC";
  return "Noto Sans JP";
}

// Google Fonts returns TTF when the UA looks like an old desktop browser;
// modern UAs get WOFF2, which satori can't read.
const FONT_UA = "Mozilla/5.0 (X11; Linux x86_64)";

async function fetchFontFromCss(cssUrl: string): Promise<ArrayBuffer> {
  const cssRes = await fetch(cssUrl, { headers: { "User-Agent": FONT_UA } });
  if (!cssRes.ok) {
    throw new Error(`Font CSS fetch failed: ${cssUrl} ${cssRes.status}`);
  }
  const css = await cssRes.text();
  // Google Fonts serves TTF binaries from a `.ttf` URL for full-font requests
  // and from a `/l/font?kit=…` URL (no extension) for subsetted requests via
  // `text=`. Match the binary URL regardless of extension, anchored on the
  // adjacent `format('truetype')` so we never grab a WOFF2 src by mistake.
  const url = css.match(/src:\s*url\((https:[^)]+)\)\s*format\('truetype'\)/)?.[1];
  if (!url) {
    throw new Error(`No TTF URL found in CSS: ${cssUrl}`);
  }
  const ttfRes = await fetch(url);
  if (!ttfRes.ok) {
    throw new Error(`TTF fetch failed: ${url} ${ttfRes.status}`);
  }
  return ttfRes.arrayBuffer();
}

async function fetchInterTtf(weight: 400 | 700): Promise<ArrayBuffer> {
  return fetchFontFromCss(`https://fonts.googleapis.com/css2?family=Inter:wght@${weight}`);
}

export async function fetchNotoOgFontSubset(
  name: NotoOgFontFamily,
  text: string,
  weight: OgFont["weight"],
): Promise<OgFont> {
  const params = new URLSearchParams({ family: `${name}:wght@${weight}`, text });
  const data = await fetchFontFromCss(`https://fonts.googleapis.com/css2?${params.toString()}`);
  return { name, data, weight, style: "normal" };
}

export async function loadOgFonts(options?: OgFontOptions): Promise<OgFont[]> {
  const tasks: Array<Promise<OgFont>> = [
    fetchInterTtf(400).then((data) => ({ name: "Inter", data, weight: 400, style: "normal" } as const)),
    fetchInterTtf(700).then((data) => ({ name: "Inter", data, weight: 700, style: "normal" } as const)),
  ];
  if (options && "text" in options) {
    const name = selectNotoOgFont(options.text, options.locale);
    if (name) tasks.push(fetchNotoOgFontSubset(name, options.text, 700));
  } else if (options?.jpSubset) {
    tasks.push(fetchNotoOgFontSubset("Noto Sans JP", options.jpSubset, 700));
  }
  return Promise.all(tasks);
}

export const loadInterFonts = () => loadOgFonts();

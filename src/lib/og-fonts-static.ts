import { readFile } from "node:fs/promises";
import path from "node:path";
import { fetchNotoOgFontSubset, selectNotoOgFont, type OgFont } from "./og-fonts";

// Build-time fonts for the static OG images, read from assets/og-fonts.
// Japanese titles fall back to a Noto Sans JP subset that matches what
// @vercel/og fetched from Google Fonts at request time (see the README there).
// Satori parses every font it is given, so the 5 MB Japanese font is only
// passed when a title needs it.

const FONT_DIR = path.join(process.cwd(), "assets", "og-fonts");

const cache = new Map<string, Promise<ArrayBuffer>>();

function readFont(file: string) {
  let font = cache.get(file);
  if (!font) {
    font = readFile(path.join(FONT_DIR, file)).then((data) =>
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer,
    );
    cache.set(file, font);
  }
  return font;
}

export async function loadStaticOgFonts(text: string, locale?: string): Promise<OgFont[]> {
  const [regular, bold] = await Promise.all([readFont("Inter-Regular.ttf"), readFont("Inter-Bold.ttf")]);
  const fonts: OgFont[] = [
    { name: "Inter", data: regular, weight: 400, style: "normal" },
    { name: "Inter", data: bold, weight: 700, style: "normal" },
  ];
  const name = selectNotoOgFont(text, locale);
  if (name) {
    try {
      const data = await readFont(`${name.replaceAll(" ", "")}-Regular-NoInter.ttf`);
      fonts.push({ name, data, weight: 400, style: "normal" });
    } catch (error) {
      if (name === "Noto Sans JP" || !(error instanceof Error && "code" in error && error.code === "ENOENT")) {
        throw error;
      }
      fonts.push(await fetchNotoOgFontSubset(name, text, 400));
    }
  }
  return fonts;
}

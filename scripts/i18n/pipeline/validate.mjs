import { assert, exactKeys } from "./model.mjs";

const forbiddenHtml = /<\s*\/?\s*(script|style|iframe|object|embed)\b/i;
const forbiddenCalques = /\b(tum[oö]randning|respirazione\s+tumorale|hoppas\s+kartell|andningsskydd)\b/iu;
const nonLatinLanguages = new Set(["ja", "ko", "zh", "ar", "he", "ru", "th", "hi"]);
const protectedProperNouns = [
  ["Tummo", /\bTummo\b/i, /\bTummo\b/i],
  ["Hope Cartel", /\bHope\s+Cartel\b/i, /\bHope\s+Cartel\b/i],
  ["Wim Hof", /\bWim\s+Hof\b/i, /\bWim\w*\s+Hof\w*\b/i],
  ["Buteyko", /\bButeyko\b/i, /\bBute[jy]k\w*\b/i],
  ["Huberman", /\bHuberman\b/i, /\bHuberman\w*\b/i],
  ["9D", /\b9D\b/i, /\b9D\b/i],
];
const protectedTokens = [
  ["interpolation", /\{\{\s*[\w.:-]+\s*\}\}|\{[\w.:-]+\}|%(?:\d+\$)?s/g],
  ["protected symbols", /[→←%₀-₉ₐ-ₜ]/gu],
];

function matchTokens(text, pattern) {
  return [...text.matchAll(pattern)].map(([token]) => token).sort();
}

function markdownUrls(text) {
  return [...text.matchAll(/\[[^\]\n]+\]\(<?((?:[^\s()<>]|\([^()]*\))+)?>?(?:\s+"[^"]*")?\)/g)]
    .map(([, url]) => url)
    .sort();
}

function numericTokens(text) {
  return matchTokens(text.normalize("NFKC"), /\p{Decimal_Number}+(?:[.,]\p{Decimal_Number}+)*/gu)
    .map((token) => token.replace(/,/g, "."))
    .sort();
}

function sameTokens(source, translation) {
  return source.length === translation.length && source.every((token, index) => token === translation[index]);
}

function validateRegionalNumbers(source, translation, locale, label) {
  const crisis = source.regionalSafety === "crisis";
  const usNumber = crisis ? "988" : "911";
  const localNumber = crisis ? locale.regionalSafety?.crisisHotlineNumber : locale.regionalSafety?.emergencyNumber;
  assert(typeof localNumber === "string" && /^\d[\d ()-]*$/.test(localNumber),
    `${label}: missing regional ${source.regionalSafety} number in locales.json`);
  assert(!numericTokens(translation).includes(usNumber), `${label}: contains US number ${usNumber}`);

  const escapedNumber = localNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regionalPattern = new RegExp(`(?<!\\d)${escapedNumber}(?!\\d)`, "g");
  assert(regionalPattern.test(translation), `${label}: expected regional number ${localNumber}`);
  const requiredSourceNumbers = numericTokens(source.text.replace(new RegExp(`(?<!\\d)${usNumber}(?!\\d)`, "g"), " "));
  const translatedNumbers = numericTokens(translation.replace(regionalPattern, " "));
  for (const token of requiredSourceNumbers) {
    assert(translatedNumbers.includes(token), `${label}: missing required numeric token ${token}`);
  }
}

export function validateTranslation(source, entry, locale, label, warn) {
  exactKeys(entry, ["sourceHash", "text"], label);
  assert(entry.sourceHash === source.sha256, `${label}: stale sourceHash`);
  const text = entry.text;
  assert(typeof text === "string" && text.trim(), `${label}: translation is empty`);

  assert(!forbiddenHtml.test(text), `${label}: forbidden HTML tag`);
  for (const [name, pattern] of protectedTokens) {
    const normalizeArrows = (value) => (name === "protected symbols" ? value.replace(/->/g, "→").replace(/<-/g, "←") : value);
    assert(sameTokens(matchTokens(normalizeArrows(source.text), pattern), matchTokens(normalizeArrows(text), pattern)), `${label}: ${name} differ`);
  }
  assert(sameTokens(markdownUrls(source.text), markdownUrls(text)), `${label}: markdown link URLs differ`);

  assert(!forbiddenCalques.test(text), `${label}: contains forbidden machine-translation calque`);
  if (source.isSeoTitle && !label.includes("-index/")) {
    if (!nonLatinLanguages.has(locale.language)) {
      for (const [noun, sourcePattern, targetPattern] of protectedProperNouns) {
        if (sourcePattern.test(source.text)) {
          assert(targetPattern.test(text), `${label}: protected proper noun "${noun}" missing from SEO title`);
        }
      }
    } else if (/\b9D\b/i.test(source.text)) {
      assert(/\b9D\b/i.test(text), `${label}: protected token "9D" missing from SEO title`);
    }
  }

  if (source.regionalSafety) {
    validateRegionalNumbers(source, text, locale, label);
  } else {
    assert(sameTokens(numericTokens(source.text), numericTokens(text)), `${label}: numeric tokens differ`);
  }

  const length = [...text].length;
  if (source.maxLength !== undefined) {
    assert(length <= source.maxLength, `${label}: ${length} characters exceeds ${source.maxLength}`);
  }
  if (source.isSeoTitle) {
    assert(text.split("|").length < 3, `${label}: title contains multiple brand separators`);
    if (length > 65) warn(`${label}: SEO title is ${length} characters`);
  }
}

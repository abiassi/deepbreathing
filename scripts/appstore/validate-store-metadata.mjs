import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";

const metadataDirectory = fileURLToPath(new URL("../../docs/appstore/localizations/", import.meta.url));
const { locales } = JSON.parse(readFileSync(new URL("../../src/i18n/locales.json", import.meta.url), "utf8"));
const origin = "https://deepbreathingexercises.com";

const storefronts = {
  "en-US": { webLocale: "en-US", playLocale: "en-US", name: "Deep Breathing: Calm & Sleep" },
  ja: { webLocale: "ja-JP", playLocale: "ja-JP", name: "Deep Breathing: 呼吸法・瞑想・睡眠" },
  "es-ES": { webLocale: "es-ES", playLocale: "es-ES", name: "Deep Breathing: Respiración" },
  "es-MX": { webLocale: "es-ES", playLocale: "es-419", name: "Deep Breathing: Respiración" },
  "de-DE": { webLocale: "de-DE", playLocale: "de-DE", name: "Deep Breathing: Atemübungen" },
  "fr-FR": { webLocale: "fr-FR", playLocale: "fr-FR", name: "Deep Breathing: Respiration" },
  "pt-BR": { webLocale: "pt-BR", playLocale: "pt-BR", name: "Deep Breathing: Respiração" },
  it: { webLocale: "it-IT", playLocale: "it-IT", name: "Deep Breathing: Respirazione" },
  "nl-NL": { webLocale: "nl-NL", playLocale: "nl-NL", name: "Deep Breathing: Ademhaling" },
  pl: { webLocale: "pl-PL", playLocale: "pl-PL", name: "Deep Breathing: Oddychanie" },
  sv: { webLocale: "sv-SE", playLocale: "sv-SE", name: "Deep Breathing: Andning" },
};

const shots = [
  "01-active-box-session", "02-mode-library-sheet", "03-duration-selector", "04-speed-settings",
  "05-completion-summary", "06-dark-mode-session",
];
const appInfoLimits = { name: 30, subtitle: 30, privacyPolicyUrl: Infinity };
const versionLimits = {
  promotionalText: 170, description: 4000, keywords: Infinity, whatsNew: 4000,
  supportUrl: Infinity, marketingUrl: Infinity,
};
const captionLimits = { title: Infinity, accent: Infinity, subtitle: Infinity };
const playStoreLimits = { title: 30, shortDescription: 80, fullDescription: 4000 };

// Limits use NFC; matching also folds compatibility characters, dashes, apostrophes, and Latin accents.
function fold(value) {
  return value.normalize("NFKD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\p{Pd}\u2212]/gu, "-")
    .replace(/[‘’]/gu, "'")
    .replace(/\s+/gu, " ")
    .trim();
}

const languageRules = {
  en: {
    timer: /\b1,\s*3,\s*5,?\s*(?:or\s+|\/\s*)10[ -]minutes?\b/u,
    disclaimer: [/\bnot a medical device\b/u, /\bdoes not diagnose,? treat,? (?:or|and) prevent\b/u, /\bconsult (?:a |your )(?:qualified )?(?:healthcare|health care) (?:provider|professional)\b/u],
    privacy: [/\bdoes not collect usage analytics\b/u, /\b(?:or|does not) track you across other companies' (?:apps|applications) (?:and|or) websites\b/u, /\bwithout an account\b/u, /\bsync\b/u],
    claims: [
      /\b(?:science[ -]backed|backed by science|(?:clinically|scientifically)[ -](?:proven|validated|backed))\b/u,
      /\b(?:cur(?:e[sd]?|ing)|treat(?:s|ed|ing)? insomnia|(?:lowers?|reduces?|decreases?) (?:your )?blood pressure|panic[ -]reset)\b/u,
      /\b(?:open[ -]?ended|unlimited (?:time|duration|sessions?)|(?:no|without a) time limit)\b/u,
      /\b(?:30|thirty)[ -]*(?:s|secs?|seconds?)\b/u,
    ],
  },
  ja: {
    timer: /(?:^|[^\d])1分?\s*[、,]\s*3分?\s*[、,]\s*5分?\s*[、,]\s*10分/u,
    disclaimer: [/医療機器では(?:なく|ありません)/u, /診断、?治療、?(?:または|および)?予防を(?:行うものではありません|行いません)/u, /医療(?:従事者|専門家)に(?:ご)?相談/u],
    privacy: [/利用状況の分析データを収集(?:せず|しません)/u, /他社のアプリやウェブサイトをまたいで[^。]*追跡しません/u, /アカウントなし/u, /同期/u],
    claims: [
      /(?:科学|臨床)(?:的|試験|研究)?(?:に|で|の)?(?:効果が)?(?:証明|実証|検証|裏付け|裏づけ|根拠)|(?:科学|エビデンス)に基づ/u,
      /(?:完治|不眠症(?:を|の)?(?:治療|改善|治す)|血圧(?:を|が)?(?:下げ|下が|低下)|パニック(?:を)?リセット)/u,
      /(?:時間(?:の)?制限(?:が)?(?:なし|なく)|時間無制限|無制限(?:の)?セッション|終了時間(?:の)?設定なし|タイマーなし|(?:^|[^\d])30\s*秒|三十秒)/u,
    ],
  },
  es: {
    timer: /\b1,\s*3,\s*5\s*(?:o|y)\s*10 minutos?\b/u,
    disclaimer: [/\bno es un (?:dispositivo|producto) medico\b/u, /\bno diagnostica,? trata,? ni previene\b/u, /\bconsulta a un profesional (?:sanitario|de la salud)\b/u],
    privacy: [/\bno recopila datos de analisis de uso\b/u, /\bni (?:te )?rastrea[^.]* de otras (?:empresas|companias)\b/u, /\bsin cuenta\b/u, /\bsincronizar\b/u],
    claims: [
      /\b(?:respaldad[oa]s? por la ciencia|con respaldo cientifico|con base cientifica|avalad[oa]s? por la ciencia|(?:probad|demostrad|comprobad|validad)[oa]s? (?:clinica|cientifica)mente|(?:clinica|cientifica)mente (?:probad|demostrad|comprobad|validad)[oa]s?)\b/u,
      /\b(?:cur(?:a[sn]?|ar|acion)|trat(?:a[n]?|ar|amiento (?:de|del)) (?:el )?insomnio|(?:baj|reduc|disminuy)[a-z]+ (?:la )?presion arterial|(?:reinicio|reseteo|reset) (?:del? )?panico|(?:reinicia|resetea) (?:el )?panico)\b/u,
      /\b(?:sin (?:limite de tiempo|limite de duracion|temporizador)|duracion (?:abierta|ilimitada|indefinida)|sesion(?:es)? (?:abierta|ilimitada)s?|(?:30|treinta)[ -]*(?:s|seg\.?|segundos?))\b/u,
    ],
  },
  de: {
    timer: /\b1,\s*3,\s*5\s*(?:oder|und)\s*10 minuten?\b/u,
    disclaimer: [/\bkein medizinprodukt\b/u, /\bdiagnostiziert,? behandelt (?:oder|und) verhindert keine\b/u, /\bwende dich an medizinisches fachpersonal\b/u],
    privacy: [/\berfasst keine nutzungsanalysedaten\b/u, /\bverfolgt dich nicht[^.]* anderer unternehmen\b/u, /\bohne konto\b/u, /\bsynchronisieren\b/u],
    claims: [
      /\b(?:wissenschaftlich|klinisch) (?:fundiert\w*|belegt\w*|bewiesen\w*|nachgewiesen\w*|validiert\w*|bestatigt\w*)\b/u,
      /\b(?:heil(?:t|en|ung|mittel)|behandelt? (?:die )?schlaflosigkeit|(?:senkt|reduziert) (?:den )?blutdruck|blutdrucksenkend\w*|panik[ -]?reset)\b/u,
      /\b(?:ohne (?:zeitlimit|zeitbegrenzung|timer)|unbegrenzte\w* (?:dauer|sitzungen?)|(?:30|dreissig|dreißig)[ -]*(?:s|sek\.?|sekunden?))\b/u,
    ],
  },
  fr: {
    timer: /\b1,\s*3,\s*5\s*(?:ou|et)\s*10 minutes?\b/u,
    disclaimer: [/\bn'est pas un dispositif medical\b/u, /\bne sert pas a diagnostiquer,? traiter (?:ou|et) prevenir\b/u, /\bconsultez un professionnel de (?:la )?sante\b/u],
    privacy: [/\bne collecte pas de statistiques d'utilisation\b/u, /\bne suit pas votre activite[^.]* d'autres entreprises\b/u, /\bsans compte\b/u, /\bsynchroniser\b/u],
    claims: [
      /\b(?:fonde|base|appuye|etaye|soutenu)e?s? (?:par|sur) la science\b|\b(?:prouve|demontre|valide)e?s? (?:scientifiquement|cliniquement)\b|\b(?:scientifiquement|cliniquement) (?:prouve|demontre|valide)e?s?\b/u,
      /\b(?:gueri(?:r|t|son|ssent)|trait(?:e|er|ement de) l'insomnie|(?:redui(?:t|re)|abaisse[r]?|fait baisser) (?:la )?(?:tension|pression) arterielle|(?:reset|reinitialisation) (?:de la )?panique)\b/u,
      /\b(?:sans (?:limite de temps|limite de duree|minuterie)|duree (?:illimitee|libre|indeterminee)|seances? illimitees?|(?:30|trente)[ -]*(?:s|sec\.?|secondes?))\b/u,
    ],
  },
  pt: {
    timer: /\b1,\s*3,\s*5\s*(?:ou|e)\s*10 minutos?\b/u,
    disclaimer: [/\bnao e um dispositivo medico\b/u, /\bnao diagnostica,? trata,? nem previne\b/u, /\bconsulte um profissional d[ae] saude\b/u],
    privacy: [/\bnao coleta dados de analise de uso\b/u, /\bnem rastreia[^.]* de outras empresas\b/u, /\bsem conta\b/u, /\bsincronizar\b/u],
    claims: [
      /\b(?:basead[oa]s? na ciencia|embasad[oa]s? cientificamente|com base cientifica|(?:comprovad|provad|validad)[oa]s? (?:cientifica|clinica)mente|(?:cientifica|clinica)mente (?:comprovad|provad|validad)[oa]s?)\b/u,
      /\b(?:cur(?:a[ms]?|ar)|trat(?:a[m]?|ar|amento d[ae]) (?:a )?insonia|(?:baix|reduz|diminu)[a-z]* (?:a )?pressao arterial|(?:reset|reinicio) (?:d[oe] )?panico|(?:redefine|reinicia) (?:o )?panico)\b/u,
      /\b(?:sem (?:limite de tempo|limite de duracao|temporizador)|duracao (?:aberta|ilimitada|indefinida)|sessoes ilimitadas|(?:30|trinta)[ -]*(?:s|seg\.?|segundos?))\b/u,
    ],
  },
  it: {
    timer: /\b1,\s*3,\s*5\s*(?:o|e)\s*10 minut[io]\b/u,
    disclaimer: [/\bnon e un dispositivo medico\b/u, /\bnon consente di diagnosticare,? trattare (?:o|e) prevenire\b/u, /\bconsulta un professionista sanitario\b/u],
    privacy: [/\bnon raccoglie dati di analisi sull'utilizzo\b/u, /\bnon ti traccia[^.]* di altre aziende\b/u, /\bsenza account\b/u, /\bsincronizzare\b/u],
    claims: [
      /\b(?:basat[oaie] sulla scienza|su base scientifica|supportat[oaie] dalla scienza|(?:provat|dimostrat|validat|comprovat)[oaie] (?:scientificamente|clinicamente)|(?:scientificamente|clinicamente) (?:provat|dimostrat|validat|comprovat)[oaie])\b/u,
      /\b(?:cur(?:a|are)|tratt(?:a|are) l'insonnia|trattamento dell'insonnia|(?:abbass|riduc|diminu)[a-z]+ (?:la )?pressione arteriosa|(?:reset|azzeramento) (?:del )?panico)\b/u,
      /\b(?:senza (?:limiti di tempo|limite di tempo|timer)|durata (?:illimitata|libera|indefinita)|sessioni illimitate|(?:30|trenta)[ -]*(?:s|sec\.?|second[io]))\b/u,
    ],
  },
  nl: {
    timer: /\b1,\s*3,\s*5\s*(?:of|en)\s*10 minuten?\b/u,
    disclaimer: [/\bgeen medisch hulpmiddel\b/u, /\bniet bedoeld om aandoeningen vast te stellen,? te behandelen (?:of|en) te voorkomen\b/u, /\braadpleeg een (?:gekwalificeerde )?zorgverlener\b/u],
    privacy: [/\bverzamelt geen gegevens voor gebruiksanalyse\b/u, /\bvolgt je niet[^.]* andere bedrijven\b/u, /\bzonder account\b/u, /\bsynchroniseren\b/u],
    claims: [
      /\b(?:wetenschappelijk|klinisch) (?:bewezen|onderbouwd|aangetoond|gevalideerd|bevestigd)\b/u,
      /\b(?:genees(?:t|middel)?|genezen|behandelt? slapeloosheid|(?:verlaag|verminder)[a-z]* (?:de |je )?bloeddruk|paniek[ -]?reset)\b/u,
      /\b(?:zonder (?:tijdslimiet|tijdlimiet|timer)|onbeperkte (?:duur|tijd|sessies?)|(?:30|dertig)[ -]*(?:s|sec\.?|seconden?))\b/u,
    ],
  },
  pl: {
    timer: /\b1,\s*3,\s*5\s*(?:lub|i)\s*10 minut\b/u,
    disclaimer: [/\bnie jest wyrobem medycznym\b/u, /\bnie s[lł]uzy do diagnozowania,? leczenia ani zapobiegania\b/u, /\bskonsultuj sie z (?:wykwalifikowanym )?pracownikiem ochrony zdrowia\b/u],
    privacy: [/\bnie zbiera danych do analizy uzytkowania\b/u, /\bnie sledzi[^.]* innych firm\b/u, /\bbez konta\b/u, /\bsynchronizowac\b/u],
    claims: [
      /\b(?:potwierdzon[aey]|udowodnion[aey]|zbadan[aey]) (?:naukowo|klinicznie)\b|\b(?:naukowo|klinicznie) (?:potwierdzon[aey]|udowodnion[aey]|sprawdzon[aey])\b/u,
      /\b(?:leczy|wylecz[a-z]*|leczenie bezsennosci|(?:obniz|zmniejsz)[a-z]* cisnienie krwi|reset paniki)\b/u,
      /\b(?:bez (?:limitu czasu|ograniczen czasowych|minutnika)|nieograniczon[aey] (?:czas|sesje?)|(?:30|trzydziesci)[ -]*(?:s|sek\.?|sekund[aey]?))\b/u,
    ],
  },
  sv: {
    timer: /\b1,\s*3,\s*5\s*(?:eller|och)\s*10 minuter\b/u,
    disclaimer: [/\bingen medicinteknisk produkt\b/u, /\binte avsedd att diagnostisera,? behandla (?:eller|och) forebygga\b/u, /\bradgor med (?:kvalificerad )?vardpersonal\b/u],
    privacy: [/\bsamlar inte in anvandningsstatistik\b/u, /\bsparar dig inte[^.]* andra foretags\b/u, /\butan konto\b/u, /\bsynkronisera\b/u],
    claims: [
      /\b(?:vetenskapligt|kliniskt) (?:bevisad\w*|stodd\w*|belagd\w*|validerad\w*|dokumenterad\w*)\b/u,
      /\b(?:botar?|behandlar? somnloshet|(?:sanker|minskar) blodtrycket|panik[ -]?reset)\b/u,
      /\b(?:utan (?:tidsgrans|tidsbegransning|timer)|obegransad\w* (?:tid|langd|pass)|(?:30|trettio)[ -]*(?:s|sek\.?|sekunder?))\b/u,
    ],
  },
};

const barredNames = /\bwim[ -]*hof\b|ウィ[ムン][ ・-]*ホフ|\bf\.?\s*d\.?\s*a\b/u;
const barredClaims = [barredNames, ...Object.values(languageRules).flatMap(({ claims }) => claims)];

function checkObject(value, keys, path, report) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    report(path, "must be an object");
    return {};
  }
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) report(`${path}.${key}`, "unexpected field");
  }
  return value;
}

function checkTextFields(value, limits, path, report) {
  const fields = checkObject(value, Object.keys(limits), path, report);
  for (const [field, limit] of Object.entries(limits)) {
    const text = fields[field];
    const fieldPath = `${path}.${field}`;
    if (typeof text !== "string" || !text.trim()) {
      report(fieldPath, "must be a non-empty string");
      continue;
    }
    const nfc = text.normalize("NFC");
    if (text !== nfc) report(fieldPath, "must be NFC-normalized");
    if ([...nfc].length > limit) report(fieldPath, `must be at most ${limit} NFC code points`);
    if (!text.isWellFormed()) report(fieldPath, "must be well-formed Unicode");
    const folded = fold(nfc);
    const matchedRule = barredClaims.find((pattern) => pattern.test(folded));
    if (matchedRule) report(fieldPath, `disallowed store wording: ${JSON.stringify(folded.match(matchedRule)[0])}`);
  }
  return fields;
}

function checkKeywords(keywords, appInfo, locale, report) {
  if (typeof keywords !== "string" || !keywords.trim()) return;
  const path = "version.keywords";
  const nfc = keywords.normalize("NFC");
  if (Buffer.byteLength(nfc, "utf8") > 100) report(path, "must be at most 100 UTF-8 bytes after NFC normalization");

  const entries = nfc.split(",");
  if (entries.some((entry) => !entry || entry !== entry.trim() || /[\r\n\t、，]/u.test(entry))) {
    report(path, "use non-empty comma-separated entries with no whitespace around commas");
  }
  const normalizedEntries = entries.map(fold);
  if (new Set(normalizedEntries).size !== entries.length) report(path, "contains duplicate keyword entries");

  const segmenter = new Intl.Segmenter(locale, { granularity: "word" });
  const tokens = (text) => [...segmenter.segment(fold(text))]
    .filter(({ isWordLike }) => isWordLike)
    .map(({ segment }) => segment);
  const reserved = new Set([appInfo.name, appInfo.subtitle]
    .filter((text) => typeof text === "string")
    .flatMap(tokens));
  const repeated = new Set(entries.flatMap(tokens).filter((token) => reserved.has(token)));
  if (repeated.size) report(path, `duplicates name/subtitle tokens: ${[...repeated].join(", ")}`);
}

function checkDescription(text, path, rules, report) {
  if (typeof text !== "string") return;
  const normalized = fold(text);
  if (!rules.timer.test(normalized)) report(path, "must list the 1, 3, 5, and 10 minute choices");
  if (!rules.disclaimer.every((pattern) => pattern.test(normalized))) {
    report(path, "must include the localized non-medical disclaimer and healthcare consultation advice");
  }
}

export function validateStoreMetadata(data, ascLocale) {
  const errors = [];
  const report = (path, message) => errors.push(`${ascLocale}.json ${path}: ${message}`);
  if (!Object.hasOwn(storefronts, ascLocale)) {
    report("ascLocale", "unsupported storefront");
    return errors;
  }

  const expected = storefronts[ascLocale];
  const { language, routePrefix } = locales.find(({ code }) => code === expected.webLocale);
  const rules = languageRules[language];
  const root = checkObject(data, ["schemaVersion", "ascLocale", "webLocale", "playLocale", "appInfo", "version", "screenshots", "playStore"], "$", report);
  for (const [key, value] of Object.entries({ schemaVersion: 1, ascLocale, webLocale: expected.webLocale, playLocale: expected.playLocale })) {
    if (root[key] !== value) report(key, `must be ${JSON.stringify(value)}`);
  }
  const appInfo = checkTextFields(root.appInfo, appInfoLimits, "appInfo", report);
  const version = checkTextFields(root.version, versionLimits, "version", report);
  const playStore = checkTextFields(root.playStore, playStoreLimits, "playStore", report);
  const screenshots = checkObject(root.screenshots, shots, "screenshots", report);
  for (const shot of shots) {
    const path = `screenshots.${shot}`;
    const { title, accent } = checkTextFields(screenshots[shot], captionLimits, path, report);
    if (typeof title === "string" && typeof accent === "string" && !title.includes(accent)) {
      report(`${path}.accent`, "must be a substring of the title");
    }
  }

  if (appInfo.name !== expected.name) report("appInfo.name", `must use the approved Deep Breathing name: ${expected.name}`);
  const marketingUrl = routePrefix ? `${origin}/${routePrefix}` : origin;
  const privacyUrl = routePrefix ? `${marketingUrl}/ios-privacy` : `${origin}/ios-privacy.html`;
  for (const [path, actual, wanted] of [
    ["appInfo.privacyPolicyUrl", appInfo.privacyPolicyUrl, privacyUrl],
    ["version.marketingUrl", version.marketingUrl, marketingUrl],
    ["version.supportUrl", version.supportUrl, `${marketingUrl}/support`],
  ]) {
    if (actual !== wanted) report(path, `must be the HTTPS URL ${wanted}`);
  }

  checkKeywords(version.keywords, appInfo, expected.webLocale, report);
  checkDescription(version.description, "version.description", rules, report);
  checkDescription(playStore.fullDescription, "playStore.fullDescription", rules, report);
  if (typeof version.description === "string") {
    const privacy = version.description.split(/\r?\n\s*\r?\n/u).some((paragraph) => {
      const normalized = fold(paragraph);
      return paragraph.includes(privacyUrl) && ["ios", "apple", "google"].every((word) => normalized.includes(word)) &&
        rules.privacy.every((pattern) => pattern.test(normalized));
    });
    if (!privacy) report("version.description", "must include the localized iOS no-analytics and no-tracking privacy paragraph, optional sync, and policy URL");
  }
  return errors;
}

export function validateStoreMetadataDirectory(directory = metadataDirectory) {
  const errors = [];
  const data = new Map();
  for (const filename of readdirSync(directory)) {
    if (!filename.endsWith(".json") || filename === "listings.json") continue;
    const ascLocale = filename.slice(0, -5);
    if (!Object.hasOwn(storefronts, ascLocale)) {
      errors.push(`${filename}: unexpected storefront file`);
      continue;
    }
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(join(directory, filename)));
      data.set(ascLocale, JSON.parse(text));
    } catch (error) {
      errors.push(`${filename}: ${error.message}`);
    }
  }
  for (const ascLocale of Object.keys(storefronts)) {
    if (!data.has(ascLocale)) {
      if (!errors.some((error) => error.startsWith(`${ascLocale}.json:`))) errors.push(`${ascLocale}.json: required storefront file is missing`);
      continue;
    }
    errors.push(...validateStoreMetadata(data.get(ascLocale), ascLocale));
  }

  const spain = data.get("es-ES")?.version;
  const mexico = data.get("es-MX")?.version;
  for (const field of ["description", "keywords"]) {
    if (typeof spain?.[field] !== "string" || typeof mexico?.[field] !== "string") continue;
    const comparable = (value) => field === "keywords" ? fold(value).split(",").map((entry) => entry.trim()).sort().join(",") : fold(value);
    if (comparable(spain[field]) === comparable(mexico[field])) {
      errors.push(`es-MX.json version.${field}: must differ from es-ES`);
    }
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = validateStoreMetadataDirectory();
  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  } else {
    console.log(`Store metadata valid for ${Object.keys(storefronts).length} storefronts.`);
  }
}

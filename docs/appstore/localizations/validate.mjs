import { readFileSync, writeFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const { build, pricing, copyright, locales } = JSON.parse(read('./listings.json'));
const englishSource = read('../listing-FINAL.md');

const origin = 'https://deepbreathingexercises.com';
const privacyPolicyUrl = origin + '/ios-privacy.html';
const limits = { name: 30, subtitle: 30, promotionalText: 170, keywords: 100, description: 4000 };
const localesByPrefix = {
  'en-US': ['English baseline', ''],
  ja: ['Japanese', 'ja'],
  'de-DE': ['German', 'de'],
  'fr-FR': ['French', 'fr'],
  'es-ES': ['Spanish (Spain)', 'es'],
  'pt-BR': ['Portuguese (Brazil)', 'pt'],
  it: ['Italian', 'it'],
  'nl-NL': ['Dutch (Netherlands and Belgium)', 'nl'],
  pl: ['Polish', 'pl'],
  sv: ['Swedish', 'sv'],
};

const englishHeadings = {
  name: 'App Store name',
  subtitle: 'Subtitle',
  promotionalText: 'Promotional Text',
  keywords: 'Keywords',
  description: 'Full Description',
  copyright: 'Copyright',
};

const wording = {
  ja: {
    headings: ['呼吸モード', '機能', '呼吸と健康', 'プライバシー'],
    disclaimer: [/医療機器ではなく、病気の診断、治療、予防を目的とするものではありません/u, /結果を保証するものではありません/u, /医療従事者に相談/u, /呼吸器[^.!?。\n]*心臓[^.!?。\n]*妊娠/u],
    privacy: [/アカウントなしで利用/u, /ログインは任意/u, /同期/u],
    claims: /診断|治療|予防|不眠|不安障害|血圧|心拍変動|睡眠改善|睡眠の質|眠れる|寝つき(?:が|を)|ストレス(?:解消|軽減)|不安を(?:解消|軽減)|効果を保証/u,
  },
  'de-DE': {
    headings: ['ATEMÜBUNGEN', 'FUNKTIONEN', 'ATMEN UND GESUNDHEIT', 'DATENSCHUTZ'],
    disclaimer: [/kein Medizinprodukt[^.!?。\n]*weder der Diagnose noch der Behandlung oder Vorbeugung/u, /nicht garantiert/u, /qualifizierten medizinischen Fachkraft/u, /Atemwegs-[^.!?。\n]*Herz-Kreislauf-[^.!?。\n]*Schwangerschaft/u],
    privacy: [/ohne Konto/u, /freiwillig/u, /synchronisiert/u],
    claims: /diagnos|behandel|behandlung|vorbeug|heil(?:t|ung)|schlafstörung|schlaflosigkeit|angststörung|blutdruck|herzrate|herzfrequenz|stressabbau|stresslinderung|stress (?:senk|reduzier)|(?:besser|schneller) (?:ein)?schlaf|(?:hilft|hilfe) beim (?:ein)?schlafen|garantier/iu,
  },
  'fr-FR': {
    headings: ['EXERCICES DE RESPIRATION', 'FONCTIONNALITÉS', 'RESPIRATION ET SANTÉ', 'CONFIDENTIALITÉ'],
    disclaimer: [/Ce n’est pas un dispositif médical/u, /ne sert ni à diagnostiquer, ni à traiter, ni à prévenir/u, /ne sont pas garantis/u, /professionnel de santé qualifié/u, /respiratoires[^.!?。\n]*cardiovasculaires[^.!?。\n]*enceinte/u],
    privacy: [/sans compte/u, /connexion facultative/u, /synchroniser/u],
    claims: /diagnosti|\btrait(?:e|er|ement|ez)\b|\bprév(?:enir|ention|ient)\b|guéri|insomni|troubles anxieux|(?:tension|pression) artérielle|variabilité (?:de la )?fréquence cardiaque|fréquence cardiaque|amélior.{0,30}sommeil|mieux dormir|aide à dormir|(?:rédui|soulag).{0,25}(?:stress|anxiété)|garanti/iu,
  },
  'es-ES': {
    headings: ['MODOS DE RESPIRACIÓN', 'FUNCIONES', 'RESPIRACIÓN Y SALUD', 'PRIVACIDAD'],
    disclaimer: [/No es un dispositivo médico y no diagnostica, trata ni previene/u, /no se garantizan/u, /profesional sanitario cualificado/u, /respiratoria[^.!?。\n]*cardiovascular[^.!?。\n]*embarazada/u],
    privacy: [/sin cuenta/u, /Si decides iniciar sesión/u, /sincronizan/u],
    claims: /diagn[oó]stic|\btrat(?:a|ar|amiento)\b|prev(?:enir|iene|ención)|\bcur(?:a|ar|ación)\b|insomnio|trastorno de ansiedad|presión arterial|frecuencia card[ií]aca|mejor.{0,20}(?:sueño|dormir)|(?:ayuda|ayudan) a dormir|(?:redu[cj]|alivi).{0,25}(?:estrés|ansiedad)|garanti/iu,
  },
  'pt-BR': {
    headings: ['MODOS DE RESPIRAÇÃO', 'RECURSOS', 'RESPIRAÇÃO E SAÚDE', 'PRIVACIDADE'],
    disclaimer: [/Não é um dispositivo médico e não diagnostica, trata nem previne/u, /não são garantidos/u, /profissional de saúde qualificado/u, /respiratória[^.!?。\n]*cardiovascular[^.!?。\n]*grávida/u],
    privacy: [/sem conta/u, /login[^.!?]*opcional/u, /sincroniza/u],
    claims: /diagn[oó]stic|\btrat(?:a|ar|amento)\b|prev(?:enir|ine|enção)|\bcur(?:a|ar)\b|insônia|transtorno de ansiedade|pressão arterial|frequência cardíaca|melhor.{0,20}(?:sono|dormir)|ajuda a dormir|(?:reduz|alivi).{0,25}(?:estresse|ansiedade)|garanti/iu,
  },
  it: {
    headings: ['TECNICHE DI RESPIRAZIONE', 'FUNZIONI', 'RESPIRAZIONE E SALUTE', 'PRIVACY'],
    disclaimer: [/Non è un dispositivo medico e non serve a diagnosticare, trattare o prevenire/u, /non sono garantiti/u, /professionista sanitario qualificato/u, /respiratori[^.!?。\n]*cardiovascolari[^.!?。\n]*gravidanza/u],
    privacy: [/senza un account/u, /accesso facoltativo/u, /sincronizza/u],
    claims: /diagnos|tratt(?:a|are|amento)\b|preven(?:ire|zione)|\bcur(?:a|are)\b|guarigione|insonnia|disturb[oi] d[’']ansia|pressione arteriosa|frequenza cardiaca|miglior.{0,25}sonno|dormire meglio|aiut[ao] a dormire|(?:ridu[cr]|allevi).{0,25}(?:stress|ansia)|garanti/iu,
  },
  'nl-NL': {
    headings: ['ADEMHALINGSTECHNIEKEN', 'FUNCTIES', 'ADEMHALING EN GEZONDHEID', 'PRIVACY'],
    disclaimer: [/geen medisch hulpmiddel en is niet bedoeld om aandoeningen vast te stellen, te behandelen of te voorkomen/u, /niet gegarandeerd/u, /gekwalificeerde zorgverlener/u, /luchtweg-[^.!?。\n]*hart- en vaat[^.!?。\n]*zwanger/u],
    privacy: [/zonder account/u, /Als je inlogt/u, /synchroniseert/u],
    claims: /diagnos|behandel|genees|genezing|slapeloosheid|slaapstoornis|angststoornis|bloeddruk|hartslagvariabiliteit|hartslag|beter slapen|helpt.{0,15}(?:slapen|inslapen)|(?:verlaag|verminder|verlicht).{0,25}(?:stress|angst)|(?:stress|angst).{0,25}(?:verminder|verlicht)|garandeer|gegarandeerd/iu,
  },
  pl: {
    headings: ['TECHNIKI ODDECHOWE', 'FUNKCJE', 'ODDYCHANIE A ZDROWIE', 'PRYWATNOŚĆ'],
    disclaimer: [/Nie jest wyrobem medycznym i nie służy do diagnozowania, leczenia ani zapobiegania/u, /nie są gwarantowane/u, /wykwalifikowanym pracownikiem ochrony zdrowia/u, /oddechowego[^.!?。\n]*krążenia[^.!?。\n]*ciąży/u],
    privacy: [/bez konta/u, /Opcjonalne logowanie/u, /synchronizację/u],
    claims: /diagnoz|lecz|wylecz|zapobiega|bezsennoś|zaburzeni.{0,10}lękow|ciśnieni.{0,10}krwi|tętno|zmiennoś.{0,15}rytmu serca|popraw.{0,15}sen|lepszy sen|ułatwi.{0,15}zasypianie|(?:redukuj|zmniejsz|łagod).{0,25}(?:stres|lęk)|gwarant/iu,
  },
  sv: {
    headings: ['ANDNINGSTEKNIKER', 'FUNKTIONER', 'ANDNING OCH HÄLSA', 'INTEGRITET'],
    disclaimer: [/ingen medicinteknisk produkt och är inte avsedd att diagnostisera, behandla eller förebygga/u, /inte garanteras/u, /kvalificerad vårdpersonal/u, /luftvägssjukdom[^.!?。\n]*hjärt-kärlsjukdom[^.!?。\n]*gravid/u],
    privacy: [/utan konto/u, /Om du väljer att logga in/u, /synkroniseras/u],
    claims: /diagnos|behandl|förebygg|bota|sömnlöshet|sömnstörning|ångestsyndrom|blodtryck|hjärtfrekvens|pulsvariabilitet|bättre sömn|sov bättre|hjälper dig att somna|(?:minska|lindra).{0,25}(?:stress|ångest)|garanter|andningsapp/iu,
  },
};

const labels = {
  name: 'Name',
  subtitle: 'Subtitle',
  promotionalText: 'Promotional text',
  keywords: 'Keywords',
  description: 'Description',
  supportUrl: 'Support URL',
  marketingUrl: 'Marketing URL',
  privacyPolicyUrl: 'Privacy policy URL',
};

const errors = [];
const counts = [];
const count = (value) => [...value].length;

function englishField(field) {
  const section = englishSource.split('\n## ' + englishHeadings[field])[1];
  return section?.split('\n```\n')[1]?.trimEnd();
}

function words(value, locale) {
  const normalized = value.normalize('NFKC').toLocaleLowerCase(locale);
  const fragments = normalized.split(/(\d+(?:-\d+)+)/u);
  const segmenter = new Intl.Segmenter(locale, { granularity: 'word' });
  return new Set(fragments.flatMap((fragment, index) => {
    if (index % 2) return [fragment];
    return [...segmenter.segment(fragment)].filter(({ isWordLike }) => isWordLike)
      .map(({ segment }) => segment);
  }));
}

function validateLocalCopy(locale, listing, error) {
  const titleWords = words(listing.name, locale);
  const subtitleWords = words(listing.subtitle, locale);
  for (const word of subtitleWords) {
    if (titleWords.has(word)) error('subtitle', 'repeats name word "' + word + '"');
  }
  const keywords = listing.keywords.split(',');
  const phrases = new Set();
  for (const keyword of keywords) {
    if (count(keyword) < 3 || !/^[\p{L}\p{M}\p{N}-]+(?: [\p{L}\p{M}\p{N}-]+)*$/u.test(keyword)) {
      error('keywords', 'use comma-separated terms of at least three characters without padding');
    }
    const normalized = keyword.normalize('NFKC').toLocaleLowerCase(locale);
    if (phrases.has(normalized)) error('keywords', 'duplicate term "' + keyword + '"');
    phrases.add(normalized);
    for (const word of words(keyword, locale)) {
      if (titleWords.has(word) || subtitleWords.has(word)) {
        error('keywords', 'repeats name or subtitle word "' + word + '"');
      }
    }
  }

  const { headings, disclaimer, claims, privacy: privacyRequirements } = wording[locale];
  const paragraphs = listing.description.split('\n\n');
  const indices = headings.map((heading) => paragraphs.indexOf(heading));
  const [modes, features, health, privacy] = indices;
  if (!(modes > 0 && modes < features && features < health && health < privacy) ||
      indices.some((index) => !paragraphs[index + 1] || headings.includes(paragraphs[index + 1]))) {
    error('description', 'requires an intro and the four populated localized sections in order');
  }

  const healthText = health >= 0 && privacy > health
    ? paragraphs.slice(health + 1, privacy).join('\n\n') : '';
  let remainingHealthText = healthText;
  for (const required of disclaimer) {
    if (!required.test(healthText)) error('description', 'missing disclaimer wording for ' + required.source);
    remainingHealthText = remainingHealthText.replace(required, '');
  }
  const otherParagraphs = paragraphs.filter((_, index) => index <= health || index >= privacy);
  const fields = { ...listing, description: [...otherParagraphs, remainingHealthText].join('\n') };
  for (const field of Object.keys(limits)) {
    const sensitive = fields[field].match(claims);
    if (sensitive) error(field, 'review potential health claim "' + sensitive[0] + '"');
    if (/\b(?:wim[\s-]*hof|hoff? method|HRV|VFC|FDA|IAP|RevenueCat)\b|ヴィム[・\s]?ホフ|心拍変動/iu.test(fields[field])) {
      error(field, 'contains a deferred feature, regulatory term, or biometric claim');
    }
  }
  const privacyText = privacy >= 0 ? paragraphs.slice(privacy + 1).join('\n\n') : '';
  if (!/(?:^|\s|https:\/\/)deepbreathingexercises\.com\/ios-privacy\.html(?=$|[\s。]|\.(?:\s|$))/u.test(privacyText)) {
    error('description', 'missing the iOS privacy URL in the privacy section');
  }
  const requiredPrivacyWording = [/Apple/u, /Google/u, ...privacyRequirements];
  if (!requiredPrivacyWording.every((pattern) => pattern.test(privacyText))) {
    error('description', 'privacy section must cover guest access and optional Apple and Google sign-in for sync');
  }
}

if (build !== 18 || pricing?.price !== 'free' || pricing?.inAppPurchases !== false) {
  errors.push('Expected free Build 18 with no in-app purchases.');
}
if (!copyright || copyright !== englishField('copyright')) errors.push('Copyright differs from listing-FINAL.md.');
for (const locale of Object.keys(locales ?? {})) {
  if (!Object.hasOwn(localesByPrefix, locale)) errors.push('Unexpected locale ' + locale);
}

for (const [locale, [, prefix]] of Object.entries(localesByPrefix)) {
  const listing = locales?.[locale];
  const error = (field, message) => errors.push(locale + ' ' + field + ': ' + message);
  if (!listing) {
    error('listing', 'missing locale');
    continue;
  }

  const lengths = {};
  for (const [field, max] of Object.entries(limits)) {
    const value = listing[field];
    if (typeof value !== 'string' || value.trim() !== value || !value) {
      error(field, 'expected a non-empty string without leading or trailing whitespace');
      continue;
    }
    lengths[field] = count(value);
    if (lengths[field] > max) error(field, lengths[field] + ' characters exceeds ' + max);
    if (locale === 'en-US' && value !== englishField(field)) error(field, 'differs from listing-FINAL.md');
    if (/@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/u.test(value)) error(field, 'contains an email address');
  }
  counts.push({ locale, ...lengths });

  const marketingUrl = prefix ? origin + '/' + prefix : origin;
  const urls = { supportUrl: marketingUrl + '/support', marketingUrl, privacyPolicyUrl };
  for (const [field, expected] of Object.entries(urls)) {
    if (listing[field] !== expected) error(field, 'expected ' + expected);
  }

  if (typeof listing.keywords === 'string') {
    const bytes = Buffer.byteLength(listing.keywords, 'utf8');
    if (bytes > 100) error('keywords', bytes + ' UTF-8 bytes exceeds 100');
  }
  if (locale !== 'en-US' && Object.keys(lengths).length === Object.keys(limits).length) {
    validateLocalCopy(locale, listing, error);
  }
}

function renderReadme() {
  const lines = [
    '# App Store Connect localizations',
    '',
    'Build 18 drafts for free v1, with no in-app purchases. The [English baseline](../listing-FINAL.md) defines the advertised feature set. Review the copy against the [health claims audit](../health-claims-audit.md) and wait for owner sign-off on the [physical-device gate](../submission-checklist.md#build-18-physical-device-gate-required-before-screenshots-or-asc-entry) before entering these drafts in App Store Connect.',
    '',
    'Edit [listings.json](listings.json) and run `node docs/appstore/localizations/validate.mjs --write-readme` from the repository root to regenerate this reference. Run the same command without the flag to validate the JSON and check that this reference is current.',
    '',
    'The English fields are copied verbatim, including existing search term overlap. The nine localized drafts use distinct name, subtitle, and keyword terms. The keyword field must fit both the 100-character limit and the 100-byte UTF-8 limit in [Apple’s platform version reference](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/).',
    '',
    'The Spanish copy can be reused for `es-MX` after a regional wording review. It uses the same `/es` web routes. Use `nl-NL` for Dutch readers in the Netherlands and Belgium.',
    '',
    '## Copyright',
    '',
    '```text',
    copyright,
    '```',
    '',
  ];
  for (const [locale, [language]] of Object.entries(localesByPrefix)) {
    lines.push('## ' + language + ' (`' + locale + '`)', '');
    for (const [field, label] of Object.entries(labels)) {
      const value = locales[locale][field];
      lines.push('### ' + label, '', '```text', value, '```', '');
    }
  }
  return lines.join('\n');
}

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--write-readme')) {
  errors.push('Usage: node docs/appstore/localizations/validate.mjs [--write-readme]');
}
if (errors.length === 0) {
  const readme = renderReadme();
  if (args[0] === '--write-readme') {
    writeFileSync(new URL('./README.md', import.meta.url), readme);
  } else {
    try {
      if (read('./README.md') !== readme) errors.push('README.md differs from listings.json. Run with --write-readme.');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      errors.push('README.md is missing. Run with --write-readme.');
    }
  }
}

console.table(counts);
for (const error of errors) console.error(error);
console.log(errors.length + ' errors across ' + counts.length + ' listings.');
if (errors.length) process.exitCode = 1;

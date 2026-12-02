import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      specifier === "./index" &&
      context.parentURL?.endsWith("/src/i18n/emails.ts")
    ) {
      return nextResolve("./index.ts", context);
    }

    return nextResolve(specifier, context);
  },
});

const { SUPPORTED_LOCALES } = await import("../../src/i18n/index.ts");
const { renderAccountDeletionEmail, resolveEmailLocale } =
  await import("../../src/i18n/emails.ts");

const request = (headers) => new Request("https://example.com", { headers });

test("the explicit locale takes precedence over Accept-Language", () => {
  assert.equal(
    resolveEmailLocale(request({ "x-dbe-locale": "JA-jp", "Accept-Language": "fr" })),
    "ja-JP",
  );
  assert.equal(
    resolveEmailLocale(request({ "x-dbe-locale": "es-MX", "Accept-Language": "en-US" })),
    "es-ES",
  );
});

test("Accept-Language uses the highest-ranked supported preference", () => {
  assert.equal(
    resolveEmailLocale(request({
      "x-dbe-locale": "ko-KR",
      "Accept-Language": "en-US;q=0.4, ko-KR, pt-PT;q=0.9, ja;q=0",
    })),
    "pt-BR",
  );
  assert.equal(
    resolveEmailLocale(request({ "Accept-Language": "sv;q=0.8, pl;q=0.8" })),
    "sv-SE",
  );
  assert.equal(
    resolveEmailLocale(request({ "Accept-Language": "ja;q=bad, it;q=0.7" })),
    "it-IT",
  );
});

test("missing and unsupported preferences fall back to English", () => {
  assert.equal(resolveEmailLocale(), "en-US");
  assert.equal(resolveEmailLocale(request({})), "en-US");
  assert.equal(
    resolveEmailLocale(request({
      "x-dbe-locale": "ko-KR",
      "Accept-Language": "ja;q=0, zh-CN, *",
    })),
    "en-US",
  );
});

const localizedCopy = {
  "en-US": ["Confirm account deletion", "Delete my account"],
  "es-ES": ["Confirma la eliminación de tu cuenta", "Eliminar mi cuenta"],
  "pt-BR": ["Confirme a exclusão da sua conta", "Excluir minha conta"],
  "fr-FR": ["Confirmez la suppression de votre compte", "Supprimer mon compte"],
  "de-DE": ["Bestätige die Löschung deines Kontos", "Mein Konto löschen"],
  "ja-JP": ["アカウント削除の確認", "アカウントを削除する"],
  "it-IT": ["Conferma l’eliminazione del tuo account", "Elimina il mio account"],
  "nl-NL": ["Bevestig de verwijdering van je account", "Mijn account verwijderen"],
  "pl-PL": ["Potwierdź usunięcie konta", "Usuń moje konto"],
  "sv-SE": ["Bekräfta att du vill radera ditt konto", "Radera mitt konto"],
};

test("all supported locales have a localized subject, action, and language metadata", () => {
  assert.deepEqual(Object.keys(localizedCopy).sort(), [...SUPPORTED_LOCALES].sort());

  for (const [locale, [expectedSubject, expectedAction]] of Object.entries(localizedCopy)) {
    const confirmationURL = "deepbreathing:///?accountDeletionToken=example";
    const { subject, html } = renderAccountDeletionEmail(locale, confirmationURL);
    assert.equal(subject, expectedSubject);
    assert.ok(html.includes(`<div lang="${locale}" dir="ltr"`));
    assert.ok(html.includes(`href="${confirmationURL}"`));
    assert.ok(html.includes(`>${expectedAction}</a>`));
  }
});

test("the English email preserves the deletion instructions and Apple settings note", () => {
  const { html } = renderAccountDeletionEmail("en-US", "https://example.com/delete");
  assert.match(html, /permanently delete your Deep Breathing Exercises account and synced practice data/);
  assert.match(html, /If you used Sign in with Apple, you can also remove Deep Breathing Exercises from your Apple ID settings after deletion/);
  assert.match(html, /If you did not request this, ignore this email and your account will remain intact/);
});

test("the confirmation URL is escaped as an HTML attribute", () => {
  const { html } = renderAccountDeletionEmail(
    "en-US",
    `https://example.com/delete?token=example&next="'<img src=x>"`,
  );

  assert.ok(html.includes(
    'href="https://example.com/delete?token=example&amp;next=&quot;&#39;&lt;img src=x&gt;&quot;"',
  ));
  assert.doesNotMatch(html, /<img\b/);
});

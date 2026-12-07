import assert from "node:assert/strict";
import test from "node:test";

import {
  EMBED_BRAND_ANCHOR,
  buildCanonicalPatternUrl,
  buildEmbedHtmlLinkSnippet,
  buildEmbedIframeSnippet,
  buildEmbedMarkdownLinkSnippet,
  buildEmbedSnippet,
  extractExternalEmbedHost,
} from "../../src/lib/embed/embed-snippets.ts";

test("buildCanonicalPatternUrl builds canonical English and localized pattern URLs", () => {
  assert.equal(
    buildCanonicalPatternUrl("box"),
    "https://deepbreathingexercises.com/breathe/box",
  );
  assert.equal(
    buildCanonicalPatternUrl("4-7-8", "/es"),
    "https://deepbreathingexercises.com/es/breathe/4-7-8",
  );
  assert.equal(
    buildCanonicalPatternUrl("coherent", "fr/"),
    "https://deepbreathingexercises.com/fr/breathe/coherent",
  );
});

test("buildEmbedIframeSnippet appends a crawlable brand-anchored credit link outside the iframe", () => {
  const embedUrl = "https://deepbreathingexercises.com/embed/box?duration=60";
  const canonicalUrl = buildCanonicalPatternUrl("box");
  const snippet = buildEmbedIframeSnippet({ embedUrl, canonicalUrl });

  const iframeCloseIndex = snippet.indexOf("</iframe>");
  const paragraphOpenIndex = snippet.indexOf("<p ");
  assert.ok(iframeCloseIndex > 0, "includes closing </iframe> tag");
  assert.ok(
    paragraphOpenIndex > iframeCloseIndex,
    "attribution <p> appears strictly outside the <iframe>",
  );
  assert.match(
    snippet,
    new RegExp(
      `<a href="${canonicalUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}" target="_blank" rel="noopener">${EMBED_BRAND_ANCHOR}</a>`,
    ),
  );
  assert.equal(
    EMBED_BRAND_ANCHOR,
    "Breathing timer by Deep Breathing Exercises",
  );
  assert.doesNotMatch(snippet, /nofollow/i);
});

test("buildEmbedSnippet supports iframe, html_link, and markdown_link formats", () => {
  const embedUrl = "https://deepbreathingexercises.com/embed/4-7-8";
  const canonicalUrl = buildCanonicalPatternUrl("4-7-8");

  assert.equal(
    buildEmbedSnippet({ format: "iframe", embedUrl, canonicalUrl }),
    buildEmbedIframeSnippet({ embedUrl, canonicalUrl }),
  );
  assert.equal(
    buildEmbedSnippet({ format: "html_link", embedUrl, canonicalUrl }),
    `<a href="https://deepbreathingexercises.com/breathe/4-7-8">${EMBED_BRAND_ANCHOR}</a>`,
  );
  assert.equal(
    buildEmbedSnippet({ format: "markdown_link", embedUrl, canonicalUrl }),
    `[${EMBED_BRAND_ANCHOR}](https://deepbreathingexercises.com/breathe/4-7-8)`,
  );
  assert.equal(
    buildEmbedHtmlLinkSnippet(canonicalUrl),
    `<a href="${canonicalUrl}">${EMBED_BRAND_ANCHOR}</a>`,
  );
  assert.equal(
    buildEmbedMarkdownLinkSnippet(canonicalUrl),
    `[${EMBED_BRAND_ANCHOR}](${canonicalUrl})`,
  );
});

test("extractExternalEmbedHost returns only the referring hostname for external HTTP(S) referrers", () => {
  assert.equal(
    extractExternalEmbedHost(
      "https://Counseling.Example.edu:8443/students/calm?token=secret#section",
      "https://deepbreathingexercises.com",
    ),
    "counseling.example.edu",
  );
  assert.equal(
    extractExternalEmbedHost(
      "http://clinic.example.org/resources/breathing",
      "https://deepbreathingexercises.com",
    ),
    "clinic.example.org",
  );
});

test("extractExternalEmbedHost skips empty, invalid, non-HTTP(S), and same-origin/same-site referrers", () => {
  const origin = "https://deepbreathingexercises.com";

  assert.equal(extractExternalEmbedHost("", origin), null);
  assert.equal(extractExternalEmbedHost("not-a-valid-url", origin), null);
  assert.equal(extractExternalEmbedHost("about:blank", origin), null);
  assert.equal(extractExternalEmbedHost("javascript:alert(1)", origin), null);
  assert.equal(extractExternalEmbedHost("file:///tmp/test.html", origin), null);
  assert.equal(
    extractExternalEmbedHost("https://deepbreathingexercises.com/embed", origin),
    null,
  );
  assert.equal(
    extractExternalEmbedHost(
      "https://www.deepbreathingexercises.com/embed",
      origin,
    ),
    null,
  );
});

import type { Metadata } from "next";
import Link from "next/link";

import { buildNativeAlternates } from "@/lib/seo/native-alternates";
import { AppStorePromotion } from "@/components/app-store-promotion";
import { JsonLd } from "@/components/seo/json-ld";
import sourceContent from "@/i18n/content/bespoke/rw03-app-pages/source/coherent-breathing-app.json";
import type {
  CoherentBreathingAppMessageId,
  CoherentBreathingAppContent,
} from "@/i18n/content/bespoke/rw03-app-pages/types";
import type { NativeRouteRenderContext } from "@/i18n/render-context";
import { resolveNativeInternalHref } from "@/i18n/route-manifest";
import { createOgImagePath } from "@/lib/seo/og-image";

const siteUrl = "https://deepbreathingexercises.com";
const sourceRoute = "/coherent-breathing-app";
const englishContent = sourceContent as CoherentBreathingAppContent;

export function createCoherentBreathingAppMetadataFromContent(
  content: CoherentBreathingAppContent,
  canonicalPath = sourceRoute,
): Metadata {
  const alternates = buildNativeAlternates(siteUrl, canonicalPath);
  const ogImageUrl = createOgImagePath(content["metadata.imageAlt"]);
  return {
    metadataBase: new URL(siteUrl),
    title: canonicalPath === sourceRoute
      ? { absolute: content["metadata.title"] }
      : content["metadata.title"],
    description: content["metadata.description"],
    alternates,
    openGraph: {
      title: content["metadata.socialTitle"],
      description: content["metadata.socialDescription"],
      url: alternates.canonical,
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: content["metadata.imageAlt"],
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: content["metadata.twitterTitle"],
      description: content["metadata.twitterDescription"],
      images: [ogImageUrl],
    },
  };
}

export function CoherentBreathingAppPage({
  content = englishContent,
  renderContext,
}: {
  content?: CoherentBreathingAppContent;
  renderContext?: NativeRouteRenderContext;
}) {
  const copy = (messageId: CoherentBreathingAppMessageId) => content[messageId];
  const canonicalPath = renderContext?.canonicalPath ?? sourceRoute;
  const canonicalUrl = new URL(canonicalPath, siteUrl).toString();
  const href = (path: string) =>
    renderContext
      ? resolveNativeInternalHref(
          path,
          renderContext.locale,
          renderContext.linkMode,
        )
      : path;
  const wordGap = renderContext?.locale === "ja-JP" ? "" : " ";
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: copy("breadcrumb.home"),
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: copy("breadcrumb.current"),
        item: canonicalUrl,
      },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: copy("faq.items.0.question"),
        acceptedAnswer: {
          "@type": "Answer",
          text: copy("faq.items.0.answer"),
        },
      },
      {
        "@type": "Question",
        name: copy("faq.items.1.question"),
        acceptedAnswer: {
          "@type": "Answer",
          text: copy("faq.items.1.answer"),
        },
      },
      {
        "@type": "Question",
        name: copy("faq.items.2.question"),
        acceptedAnswer: {
          "@type": "Answer",
          text: copy("faq.items.2.answer"),
        },
      },
      {
        "@type": "Question",
        name: copy("faq.items.3.question"),
        acceptedAnswer: {
          "@type": "Answer",
          text: copy("faq.items.3.answer"),
        },
      },
      {
        "@type": "Question",
        name: copy("faq.items.4.question"),
        acceptedAnswer: {
          "@type": "Answer",
          text: copy("faq.items.4.answer"),
        },
      },
      {
        "@type": "Question",
        name: copy("faq.items.5.question"),
        acceptedAnswer: {
          "@type": "Answer",
          text: copy("faq.items.5.answer"),
        },
      },
      {
        "@type": "Question",
        name: copy("schemaFaq.items.6.question"),
        acceptedAnswer: {
          "@type": "Answer",
          text: copy("schemaFaq.items.6.answer"),
        },
      },
    ],
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <JsonLd data={[breadcrumbSchema, faqSchema]} />

      <header className="space-y-4">
        <p className="text-xs uppercase tracking-[0.35em] text-primary">
          {copy("hero.eyebrow")}
        </p>
        <p className="text-xs text-muted-foreground">{copy("hero.updated")}</p>
        <h1 className="text-4xl font-semibold text-foreground sm:text-5xl">
          {copy("hero.title")}
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          {copy("hero.intro")}
        </p>
      </header>

      <AppStorePromotion variant="landing" />

      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="glow-card rounded-[32px] border border-border bg-card p-6">
          <h2 className="text-2xl font-semibold text-card-foreground">
            {copy("starter.title")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {copy("starter.body")}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link prefetch={false}
              href={href("/breathe/coherent")}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              {copy("starter.primaryAction")}
            </Link>
            <Link prefetch={false}
              href={href("/breathing-app")}
              className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-card-foreground"
            >
              {copy("starter.secondaryAction")}
            </Link>
          </div>
        </div>

        <div className="glow-card rounded-[32px] border border-border bg-card p-6">
          <h2 className="text-2xl font-semibold text-card-foreground">
            {copy("settings.title")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {copy("settings.intro")}
          </p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>{copy("settings.items.0")}</li>
            <li>{copy("settings.items.1")}</li>
            <li>{copy("settings.items.2")}</li>
            <li>{copy("settings.items.3")}</li>
          </ul>
          <div className="mt-5">
            <Link prefetch={false}
              href={href("/breathe/coherent#how-to")}
              className="text-sm font-semibold text-primary hover:underline"
            >
              {copy("settings.action")}
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-12 space-y-6">
        <div className="glow-card rounded-[32px] border border-border bg-card p-8">
          <h2 className="text-2xl font-semibold text-card-foreground">
            {copy("faq.items.0.question")}
          </h2>
          <div className="mt-4 space-y-4 text-muted-foreground">
            <p>{copy("definition.paragraphs.0")}</p>
            <p>{copy("definition.paragraphs.1")}</p>
            <p>{copy("definition.paragraphs.2")}</p>
            <p>{copy("definition.paragraphs.3")}</p>
          </div>
        </div>

        <div className="glow-card rounded-[32px] border border-border bg-card p-8">
          <h2 className="text-2xl font-semibold text-card-foreground">
            {copy("benefits.title")}
          </h2>
          <div className="mt-4 space-y-4 text-muted-foreground">
            <p>{copy("benefits.intro")}</p>
            <ul className="space-y-3">
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("benefits.items.0.label")}
                  </strong>
                  {wordGap}
                  {copy("benefits.items.0.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("benefits.items.1.label")}
                  </strong>
                  {wordGap}
                  {copy("benefits.items.1.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("benefits.items.2.label")}
                  </strong>
                  {wordGap}
                  {copy("benefits.items.2.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("benefits.items.3.label")}
                  </strong>
                  {wordGap}
                  {copy("benefits.items.3.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("benefits.items.4.label")}
                  </strong>
                  {wordGap}
                  {copy("benefits.items.4.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("benefits.items.5.label")}
                  </strong>
                  {wordGap}
                  {copy("benefits.items.5.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("benefits.items.6.label")}
                  </strong>
                  {wordGap}
                  {copy("benefits.items.6.body")}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="glow-card rounded-[32px] border border-border bg-card p-8">
          <h2 className="text-2xl font-semibold text-card-foreground">
            {copy("mechanism.title")}
          </h2>
          <div className="mt-4 space-y-4 text-muted-foreground">
            <p>{copy("mechanism.paragraphs.0")}</p>
            <p>{copy("mechanism.paragraphs.1")}</p>
            <p>{copy("mechanism.paragraphs.2")}</p>
            <p>{copy("mechanism.paragraphs.3")}</p>
            <p>{copy("mechanism.paragraphs.4")}</p>
            <p>{copy("mechanism.paragraphs.5")}</p>
          </div>
        </div>

        <div className="glow-card rounded-[32px] border border-border bg-card p-8">
          <h2 className="text-2xl font-semibold text-card-foreground">
            {copy("practice.title")}
          </h2>
          <div className="mt-4 space-y-4 text-muted-foreground">
            <p>{copy("practice.intro")}</p>
            <ul className="space-y-3">
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("practice.items.0.label")}
                  </strong>
                  {wordGap}
                  {copy("practice.items.0.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("practice.items.1.label")}
                  </strong>
                  {wordGap}
                  {copy("practice.items.1.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("practice.items.2.label")}
                  </strong>
                  {wordGap}
                  {copy("practice.items.2.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("practice.items.3.label")}
                  </strong>
                  {wordGap}
                  {copy("practice.items.3.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("practice.items.4.label")}
                  </strong>
                  {wordGap}
                  {copy("practice.items.4.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("practice.items.5.label")}
                  </strong>
                  {wordGap}
                  {copy("practice.items.5.body")}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>
                  <strong className="text-card-foreground">
                    {copy("practice.items.6.label")}
                  </strong>
                  {wordGap}
                  {copy("practice.items.6.body")}
                </span>
              </li>
            </ul>
            <p className="mt-4">
              <strong className="text-card-foreground">
                {copy("practice.note.label")}
              </strong>
              {wordGap}
              {copy("practice.note.body")}
            </p>
          </div>
        </div>

        <div className="glow-card rounded-[32px] border border-border bg-card p-8">
          <h2 className="text-2xl font-semibold text-card-foreground">
            {copy("faq.title")}
          </h2>
          <div className="mt-6 space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-card-foreground">
                {copy("faq.items.0.question")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {copy("faq.items.0.answer")}
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-card-foreground">
                {copy("faq.items.1.question")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {copy("faq.items.1.answer")}
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-card-foreground">
                {copy("faq.items.2.question")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {copy("faq.items.2.answer")}
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-card-foreground">
                {copy("faq.items.3.question")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {copy("faq.items.3.answer")}
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-card-foreground">
                {copy("faq.items.4.question")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {copy("faq.items.4.answer")}
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-card-foreground">
                {copy("faq.items.5.question")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {copy("faq.items.5.answer")}
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-card-foreground">
                {copy("faq.items.6.question")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {copy("faq.items.6.answer")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-3">
        <div className="glow-card rounded-[32px] border border-border bg-card p-6">
          <h2 className="text-xl font-semibold text-card-foreground">
            {copy("features.items.0.title")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {copy("features.items.0.body")}
          </p>
        </div>
        <div className="glow-card rounded-[32px] border border-border bg-card p-6">
          <h2 className="text-xl font-semibold text-card-foreground">
            {copy("features.items.1.title")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {copy("features.items.1.body")}
          </p>
        </div>
        <div className="glow-card rounded-[32px] border border-border bg-card p-6">
          <h2 className="text-xl font-semibold text-card-foreground">
            {copy("features.items.2.title")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {copy("features.items.2.body")}
          </p>
        </div>
      </section>

      <section className="mt-12 glow-card rounded-[32px] border border-border bg-card p-8">
        <h2 className="text-2xl font-semibold text-card-foreground">
          {copy("comparison.title")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {copy("comparison.intro")}
        </p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="py-3 text-left font-semibold text-card-foreground">
                  {copy("comparison.headers.technique")}
                </th>
                <th className="py-3 text-left font-semibold text-card-foreground">
                  {copy("comparison.headers.pattern")}
                </th>
                <th className="py-3 text-left font-semibold text-card-foreground">
                  {copy("comparison.headers.bestFor")}
                </th>
                <th className="py-3 text-left font-semibold text-card-foreground">
                  {copy("comparison.headers.duration")}
                </th>
              </tr>
            </thead>
            <tbody className="text-muted-foreground">
              <tr className="border-b border-border/50 bg-primary/5">
                <td className="py-3 font-medium text-card-foreground">
                  {copy("comparison.rows.0.technique")}
                </td>
                <td className="py-3">{copy("comparison.rows.0.pattern")}</td>
                <td className="py-3">{copy("comparison.rows.0.bestFor")}</td>
                <td className="py-3">{copy("comparison.rows.0.duration")}</td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-3 font-medium text-card-foreground">
                  {copy("comparison.rows.1.technique")}
                </td>
                <td className="py-3">{copy("comparison.rows.1.pattern")}</td>
                <td className="py-3">{copy("comparison.rows.1.bestFor")}</td>
                <td className="py-3">{copy("comparison.rows.1.duration")}</td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-3 font-medium text-card-foreground">
                  {copy("comparison.rows.2.technique")}
                </td>
                <td className="py-3">{copy("comparison.rows.2.pattern")}</td>
                <td className="py-3">{copy("comparison.rows.2.bestFor")}</td>
                <td className="py-3">{copy("comparison.rows.2.duration")}</td>
              </tr>
              <tr>
                <td className="py-3 font-medium text-card-foreground">
                  {copy("comparison.rows.3.technique")}
                </td>
                <td className="py-3">{copy("comparison.rows.3.pattern")}</td>
                <td className="py-3">{copy("comparison.rows.3.bestFor")}</td>
                <td className="py-3">{copy("comparison.rows.3.duration")}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12 space-y-4">
        <p className="text-sm uppercase tracking-widest text-primary">
          {copy("related.label")}
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Link prefetch={false}
            href={href("/breathe/pursed-lip")}
            className="group glow-card rounded-[28px] border border-border bg-card p-5 transition hover:border-primary"
          >
            <p className="text-lg font-semibold text-card-foreground">
              {copy("related.cards.0.title")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {copy("related.cards.0.body")}
            </p>
            <span className="mt-3 inline-flex items-center text-sm font-semibold text-primary">
              {copy("related.action")}
            </span>
          </Link>
          <Link prefetch={false}
            href={href("/breathe/belly")}
            className="group glow-card rounded-[28px] border border-border bg-card p-5 transition hover:border-primary"
          >
            <p className="text-lg font-semibold text-card-foreground">
              {copy("related.cards.1.title")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {copy("related.cards.1.body")}
            </p>
            <span className="mt-3 inline-flex items-center text-sm font-semibold text-primary">
              {copy("related.action")}
            </span>
          </Link>
          <Link prefetch={false}
            href={href("/breathe/ujjayi")}
            className="group glow-card rounded-[28px] border border-border bg-card p-5 transition hover:border-primary"
          >
            <p className="text-lg font-semibold text-card-foreground">
              {copy("related.cards.2.title")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {copy("related.cards.2.body")}
            </p>
            <span className="mt-3 inline-flex items-center text-sm font-semibold text-primary">
              {copy("related.action")}
            </span>
          </Link>
          <Link prefetch={false}
            href={href("/breathe/buteyko")}
            className="group glow-card rounded-[28px] border border-border bg-card p-5 transition hover:border-primary"
          >
            <p className="text-lg font-semibold text-card-foreground">
              {copy("related.cards.3.title")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {copy("related.cards.3.body")}
            </p>
            <span className="mt-3 inline-flex items-center text-sm font-semibold text-primary">
              {copy("related.action")}
            </span>
          </Link>
        </div>
      </section>

      <section className="mt-12 glow-card rounded-[32px] border border-border bg-card p-6">
        <h2 className="text-2xl font-semibold text-card-foreground">
          {copy("moreTools.title")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {copy("moreTools.intro")}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link prefetch={false}
            href={href("/box-breathing-app")}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-card-foreground"
          >
            {copy("moreTools.links.0.label")}
          </Link>
          <Link prefetch={false}
            href={href("/4-7-8-breathing-timer")}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-card-foreground"
          >
            {copy("moreTools.links.1.label")}
          </Link>
          <Link prefetch={false}
            href={href("/2-minute-breathing-exercise")}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-card-foreground"
          >
            {copy("moreTools.links.2.label")}
          </Link>
          <Link prefetch={false}
            href={href("/for/running")}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-card-foreground"
          >
            {copy("moreTools.links.3.label")}
          </Link>
          <Link prefetch={false}
            href={href("/breathe")}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-card-foreground"
          >
            {copy("moreTools.links.4.label")}
          </Link>
        </div>
      </section>

      <footer className="mt-12 rounded-[32px] border border-border bg-card p-6 text-center">
        <p className="text-xs text-muted-foreground">{copy("footer.safety")}</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <Link prefetch={false}
            href={href("/breathe")}
            className="underline underline-offset-2 transition-colors hover:text-foreground"
          >
            {copy("footer.links.0.label")}
          </Link>
          <Link prefetch={false}
            href={href("/for")}
            className="underline underline-offset-2 transition-colors hover:text-foreground"
          >
            {copy("footer.links.1.label")}
          </Link>
          <Link prefetch={false}
            href={href("/breathing-app")}
            className="underline underline-offset-2 transition-colors hover:text-foreground"
          >
            {copy("footer.links.2.label")}
          </Link>
          <Link prefetch={false}
            href={href("/about")}
            className="underline underline-offset-2 transition-colors hover:text-foreground"
          >
            {copy("footer.links.3.label")}
          </Link>
          <Link prefetch={false}
            href={href("/about/abi")}
            className="underline underline-offset-2 transition-colors hover:text-foreground"
          >
            {copy("footer.links.4.label")}
          </Link>
          <Link prefetch={false}
            href={href("/embed")}
            className="underline underline-offset-2 transition-colors hover:text-foreground"
          >
            {copy("footer.links.5.label")}
          </Link>
          <Link prefetch={false}
            href={href("/privacy")}
            className="underline underline-offset-2 transition-colors hover:text-foreground"
          >
            {copy("footer.links.6.label")}
          </Link>
        </div>
      </footer>
    </main>
  );
}

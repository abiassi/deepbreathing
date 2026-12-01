import type { Metadata } from "next";
import sourceContent from "@/i18n/content/bespoke/home/source.json";
import type { HomePageContent } from "@/i18n/content/bespoke/home/types";
import type { ModeName } from "@/components/resonance/types";
import { ResonanceClient as Resonance } from "@/components/resonance/resonance-client";
import { buildNativeAlternates } from "@/lib/seo/native-alternates";

import { HomePage } from "./home-page";

const englishContent = sourceContent as unknown as HomePageContent;

export const metadata: Metadata = {
  alternates: buildNativeAlternates(englishContent.site.baseUrl, "/"),
};

export default function EnglishHomePage() {
  return (
    <HomePage
      content={englishContent}
      resonance={(
        <Resonance
          apiKey={process.env.NEXT_PUBLIC_GEMINI_API_KEY}
          className="flex-1 min-h-[60vh] w-full overflow-hidden lg:min-h-screen"
          defaultMode={"Box Breathing" as ModeName}
        />
      )}
    />
  );
}

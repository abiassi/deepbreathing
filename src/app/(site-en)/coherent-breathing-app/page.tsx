import sourceContent from "@/i18n/content/bespoke/rw03-app-pages/source/coherent-breathing-app.json";
import type { CoherentBreathingAppContent } from "@/i18n/content/bespoke/rw03-app-pages/types";

import {
  CoherentBreathingAppPage,
  createCoherentBreathingAppMetadataFromContent,
} from "./coherent-breathing-app-page";

const title = "Free Coherent Breathing App for HRV Practice";
const description =
  "Open a free breathing pacer in your browser. Follow equal inhales and exhales with no holds, download or signup. The app guides your pace without measuring HRV.";

const englishContent: CoherentBreathingAppContent = {
  ...sourceContent,
  "metadata.title": title,
  "metadata.description": description,
  "metadata.socialTitle": title,
  "metadata.socialDescription": description,
  "metadata.twitterTitle": title,
  "metadata.twitterDescription": description,
  "hero.updated": "Updated December 2026",
  "hero.intro": "Use this free browser app to practice slow, even breathing. It guides your pace without measuring your heart rate variability (HRV). No download or signup needed.",
  "starter.title": "How to use the pacer",
  "starter.body": "Open the pacer, then press Start. The default rhythm is 5.5 seconds in and 5.5 seconds out, with no holds. Keep each breath gentle and adjust the pace for comfort.",
  "starter.primaryAction": "Open the coherent breathing pacer",
  "settings.items.1": "Default: 5.5s in / 5.5s out (about 5.45 breaths/min)",
};

export const metadata =
  createCoherentBreathingAppMetadataFromContent(englishContent);

export default function Page() {
  return <CoherentBreathingAppPage content={englishContent} />;
}

import sourceContent from "@/i18n/content/bespoke/rw03-app-pages/source/box-breathing-app.json";
import type { BoxBreathingAppContent } from "@/i18n/content/bespoke/rw03-app-pages/types";

import {
  BoxBreathingAppPage,
  createBoxBreathingAppMetadataFromContent,
} from "./box-breathing-app-page";

const title = "Free Box Breathing App | 4-4-4-4 Timer Online";
const description =
  "Follow a free visual box breathing timer in your browser. Each round takes 16 seconds at the default pace. No download or signup required.";

const englishContent: BoxBreathingAppContent = {
  ...sourceContent,
  "metadata.title": title,
  "metadata.description": description,
  "metadata.socialTitle": title,
  "metadata.socialDescription": description,
  "metadata.twitterTitle": title,
  "metadata.twitterDescription": description,
  "hero.intro": "Press Start to follow the animation, or adjust the four counts to a pace that feels comfortable. You can use the timer here without an account.",
  "quickAnswer.title": "How long is one round?",
  "quickAnswer.body": "Breathe in for 4 seconds, hold for 4, breathe out for 4, then hold for 4. One round takes 16 seconds. Four rounds take 1 minute and 4 seconds.",
  "faq.items.2.answer": "Try three rounds at the default pace. That takes 48 seconds, so you have time to return to normal breathing within a minute. If the holds feel uncomfortable, shorten them or breathe normally. Stop if you feel light-headed.",
  "settings.items.3": "If you feel light-headed, stop and return to normal breathing.",
};

export const metadata =
  createBoxBreathingAppMetadataFromContent(englishContent);

export default function Page() {
  return <BoxBreathingAppPage content={englishContent} />;
}

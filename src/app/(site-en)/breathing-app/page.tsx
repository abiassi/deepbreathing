import sourceContent from "@/i18n/content/bespoke/rw03-app-pages/source/breathing-app.json";
import type { BreathingAppContent } from "@/i18n/content/bespoke/rw03-app-pages/types";

import {
  BreathingAppPage,
  createBreathingAppMetadataFromContent,
} from "./breathing-app-page";

const title = "Free Breathing App | Breathwork in Your Browser";
const description =
  "Choose a breathing pattern, set a timer and follow the moving circle. Adjust the pace or turn off sound in this free breathwork app. No download or sign-up.";

const englishContent: BreathingAppContent = {
  ...sourceContent,
  "metadata.title": title,
  "metadata.description": description,
  "metadata.socialTitle": title,
  "metadata.socialDescription": description,
  "metadata.twitterTitle": title,
  "metadata.twitterDescription": description,
  "metadata.imageAlt": title,
  "hero.intro":
    "Use this free breathwork app in your browser. Set the timer, pace and sound without signing up.",
  "starter.title": "Try one minute",
  "starter.body":
    "Choose 1 min and press play. Follow the circle at a comfortable pace.",
  "starter.primaryAction": "Open the web app",
  "included.title": "Which pattern should I try?",
  "included.items.0": "Box breathing has four equal parts, including two holds.",
  "included.items.1": "4-7-8 has one hold and a longer exhale.",
  "included.items.2": "Coherent breathing has even breaths and no holds.",
  "included.items.3.suffix": "pairs two inhales with a longer exhale.",
  "features.items.0.title": "Choose your session length",
  "features.items.0.body":
    "Tap the time below the circle to see the options. Try 30 seconds if you just want to see how a pattern feels.",
  "features.items.1.title": "Find a comfortable pace",
  "features.items.1.body":
    "Open Settings to change the pace or switch patterns. If you feel dizzy or short of breath, stop and breathe normally.",
  "features.items.2.title": "Practice in silence",
  "features.items.2.body":
    "Choose Off under Sound in Settings. You can still follow the circle and the words on screen.",
  "popularTimers.intro": "Choose a pattern or try a two-minute session.",
  "goals.intro": "Choose a short session or read a guide before you practice.",
  "visualizer.body":
    "Use the arrows below the circle to switch patterns. Breathe in as the circle grows and out as it shrinks.",
  "install.title": "Do I need the iPhone app or an account?",
  "install.body":
    "No. Bookmark the web app to come back on your phone or computer. Sign in if you want to save settings across devices.",
};

export const metadata = createBreathingAppMetadataFromContent(englishContent);

export default function Page() {
  return <BreathingAppPage content={englishContent} />;
}

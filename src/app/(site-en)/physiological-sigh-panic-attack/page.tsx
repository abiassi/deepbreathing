import source from "@/i18n/content/bespoke/resonance-guides/source/physiological-sigh-panic-attack.json";
import type { ResonanceGuideContent } from "@/i18n/content/bespoke/resonance-guides/types";

import {
  createResonanceGuideMetadataFromContent,
  ResonanceGuidePage,
} from "../resonance-guide-page";

const title = "Physiological Sigh for Panic Attacks";
const description =
  "Try one gentle double inhale and an easy exhale for familiar panic symptoms. Learn when to skip the exercise, stop or seek emergency care.";
const questions = [
  {
    question: "Do I need to take two full breaths in?",
    answer:
      "No. Take a small, easy breath and add a little more air only if that feels natural. Skip the extra sip if you feel full or uncomfortable.",
  },
  {
    question: "How many sighs should I do?",
    answer:
      "Try one, then let your breathing settle naturally. Stop if you feel dizzy, breathless or more anxious. There is no need to repeat it until you feel calm.",
  },
  {
    question: "Can a sigh tell me whether this is panic?",
    answer:
      "No. Even if symptoms ease, that cannot rule out a medical problem. Seek urgent medical advice for new, unusual or unexplained symptoms.",
  },
];
const content: ResonanceGuideContent = {
  ...source,
  metadata: {
    title,
    description,
    socialTitle: title,
    socialDescription: description,
    twitterTitle: title,
    twitterDescription: description,
    imageAlt: title,
  },
  schema: {
    ...source.schema,
    articleHeadline: title,
    articleDescription: description,
    faq: questions,
  },
  hero: {
    eyebrow: "Breathing guide",
    title: "A gentle sigh during panic",
    intro:
      "New or severe chest pain, severe trouble breathing or fainting? Call local emergency services immediately.",
  },
  updated: "Updated December 26, 2026",
  urgentProtocol: {
    title: "If this feels like familiar panic and you are safe",
    items: [
      {
        title: "Sit down.",
        detail: "Rest your feet on the floor and let your shoulders drop.",
      },
      {
        title: "Breathe in gently.",
        detail:
          "If comfortable, add a small second sip of air through your nose without breathing out in between.",
      },
      {
        title: "Sigh out softly.",
        detail:
          "Let air escape through your mouth a little longer than you breathed in. Avoid forcing the last bit out.",
      },
    ],
    action: "See the optional sigh timer",
  },
  prose: {
    title: "What a sigh can and cannot do",
    paragraphs: [
      {
        text: "A longer exhale gives you a simple sensation to follow. Repeated deep or fast breaths can leave you lightheaded. Let your breathing return to its usual rhythm after one sigh.",
      },
      {
        text: "Balban and colleagues studied five minutes of daily practice over a month (Cell Reports Medicine, 2023). They measured changes in mood and breathing rate. The study did not establish that one sigh stops a panic attack or that relief follows a set timeline.",
      },
    ],
  },
  numberedSteps: {
    title: "If focusing on your breath feels worse",
    steps: [
      {
        title: "Stop following the timer",
        body: "Breathe normally. Keep your eyes open if that helps you feel oriented.",
      },
      {
        title: "Notice your surroundings",
        body: "Feel the chair under you. Name three objects you see and listen for a sound nearby.",
      },
      {
        title: "Get support",
        body: "Ask someone to stay with you. If attacks recur or affect your daily life, talk with a healthcare professional about treatment.",
      },
    ],
  },
  faq: { title: "Questions about the physiological sigh", items: questions },
  footer: {
    ...source.footer,
    safety:
      "This guide cannot diagnose panic. Call emergency services for possible emergencies, including sudden trouble speaking or weakness on one side. Do not delay care to try breathing exercises.",
  },
};
const sourceRoute = "/physiological-sigh-panic-attack";

export const metadata = createResonanceGuideMetadataFromContent(
  content,
  sourceRoute,
);

export default function PhysiologicalSighPanicAttackPage() {
  return (
    <ResonanceGuidePage
      route="physiological-sigh-panic-attack"
      content={content}
    />
  );
}

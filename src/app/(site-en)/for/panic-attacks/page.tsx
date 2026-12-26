import { useCasePageMap, type UseCasePageContent } from "@/data/use-case-pages";
import {
  UseCasePage,
  createUseCaseMetadataFromContent,
} from "../use-case-page";

const original = useCasePageMap["panic-attacks"];
const title = "Breathing for Panic Attacks and When to Get Help";
const description =
  "Learn when to seek emergency help, how to try gentle breathing during familiar panic symptoms and how to ground yourself if focusing on breath feels worse.";

const content: UseCasePageContent = {
  slug: original.slug,
  mode: original.mode,
  breathingPageSlug: original.breathingPageSlug,
  hero: {
    title: "Breathing for panic attacks",
    subtitle:
      "New or severe chest pain, severe trouble breathing or fainting? Call local emergency services now.",
    intro:
      "If you recognize these feelings from previous panic attacks and feel safe, sit somewhere supported. Let your breath come and go at its own pace.",
  },
  meta: {
    ...original.meta,
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    twitterTitle: title,
    twitterDescription: description,
    dateModified: "2026-12-26",
  },
  keywords: [
    "breathing for panic attacks",
    "panic attack grounding",
    "gentle breathing",
  ],
  problem: {
    heading: "Could this be something else?",
    content:
      "A racing heart, tingling and dizziness can happen during panic. Other conditions can feel similar. If symptoms are new, different or unexplained, get urgent medical advice. Sudden weakness on one side or trouble speaking also requires emergency care. Never wait for a timer to finish before calling for help.",
  },
  solution: {
    heading: "Choose one thing to focus on",
    content:
      "Feel your feet against the floor. If breathing feels comfortable, notice the air leaving your nose or mouth. You can also look around and name three things you can see.",
    whyThisPattern:
      "The timer shows a physiological sigh with two inhales and a longer exhale. You can skip the second inhale or ignore the timer entirely. There is no target to hit.",
  },
  science: {
    heading: "Why keep breaths gentle?",
    points: [
      {
        mechanism: "Overbreathing",
        explanation:
          "Taking repeated large or rapid breaths can lower carbon dioxide in your blood and make you feel lightheaded. If that happens, stop the exercise and return to normal breathing.",
      },
      {
        mechanism: "What the research measured",
        explanation:
          "A study of five minutes of daily breathing practice over a month measured mood and breathing rate. It did not test how quickly a sigh could end a panic attack.",
      },
    ],
  },
  howTo: {
    steps: [
      {
        name: "Get comfortable",
        instruction:
          "Sit with your back supported. Loosen anything tight around your chest.",
      },
      {
        name: "Take an easy breath",
        instruction:
          "Let the air come in gently through your nose if comfortable. Avoid filling your lungs to capacity.",
      },
      {
        name: "Let the air out",
        instruction:
          "Breathe out softly through your mouth without pushing or holding. Pause the exercise if you feel dizzy, short of breath or more distressed.",
      },
    ],
    tips: [
      "If counting feels stressful, leave it out.",
      "Ask someone you trust to sit with you if that helps.",
    ],
  },
  faqs: [
    {
      question: "Can breathing stop a panic attack immediately?",
      answer:
        "There is no reliable countdown. Some people find a gentle rhythm helpful. If breathing feels harder or symptoms worsen, stop and seek help.",
    },
    {
      question: "What if paying attention to breathing makes panic worse?",
      answer:
        "Let your breathing take care of itself. Name a color you see, a sound you hear and a surface you can feel.",
    },
    {
      question: "What if the attacks keep happening?",
      answer:
        "Talk to a healthcare professional, especially if fear of another attack changes your daily routine. Ask about treatment options such as cognitive behavioral therapy.",
    },
  ],
  references: [
    {
      title: "Panic disorder",
      source: "NHS",
      url: "https://www.nhs.uk/mental-health/conditions/panic-disorder/",
    },
    {
      title: "Breathing exercises for stress",
      source: "NHS",
      url: "https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/",
    },
    {
      title: "Heart attack",
      source: "NHS",
      url: "https://www.nhs.uk/conditions/heart-attack/",
    },
    {
      title: "Symptoms of a stroke",
      source: "NHS",
      url: "https://www.nhs.uk/conditions/stroke/symptoms/",
    },
    {
      title:
        "Brief structured respiration practices enhance mood and reduce physiological arousal",
      source: "Balban et al., Cell Reports Medicine (2023)",
      url: "https://doi.org/10.1016/j.xcrm.2022.100895",
    },
  ],
  disclaimer:
    "This guide cannot diagnose symptoms. If you think you may be having a medical emergency, call local emergency services immediately.",
  relatedTechnique: {
    slug: "physiological-sigh",
    callToAction: "Explore the physiological sigh timer",
  },
  relatedUseCases: [
    { slug: "anxiety", teaser: "Breathing options for everyday anxiety" },
  ],
  relatedGuides: [
    {
      href: "/physiological-sigh-panic-attack",
      title: "How to try one gentle sigh",
      teaser: "When to skip the second inhale and when to stop",
    },
  ],
};

export const metadata = createUseCaseMetadataFromContent(content);

export default function PanicAttacksPage() {
  return <UseCasePage slug={content.slug} content={content} />;
}

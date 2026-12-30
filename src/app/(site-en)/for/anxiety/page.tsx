import { useCasePageMap, type UseCasePageContent } from "@/data/use-case-pages";
import {
  UseCasePage,
  createUseCaseMetadataFromContent,
} from "../use-case-page";

const original = useCasePageMap.anxiety;
const title = "Breathing Exercises for Anxiety at Your Own Pace";
const description =
  "Breathe gently without holds or use a free box breathing timer. Learn how the four cues work, when to stop and when to seek help.";

const content: UseCasePageContent = {
  slug: original.slug,
  mode: original.mode,
  breathingPageSlug: original.breathingPageSlug,
  hero: {
    title: "Breathing exercises for anxiety",
    subtitle:
      "Try box breathing. To skip the holds, breathe gently without the timer.",
    intro:
      "Sit with your back supported and your feet on the floor. Let one easy breath come in through your nose and flow out through your mouth. There’s no need to take a big breath or follow a count.",
  },
  meta: {
    ...original.meta,
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    twitterTitle: title,
    twitterDescription: description,
    dateModified: "2026-12-30",
  },
  keywords: ["breathing exercises for anxiety", "box breathing", "gentle breathing"],
  disclaimer:
    "Call local emergency services now if you have severe trouble breathing, a tight or heavy chest, or sudden chest pain that won’t go away. Don’t wait for the timer to finish.",
  problem: {
    heading: "What if focusing on my breath makes me more anxious?",
    content:
      "Stop the exercise and let your breathing take care of itself. Feel where your feet touch the floor, look for a color in the room or listen for a nearby sound. If symptoms are new, different or unexplained, get medical advice.",
  },
  solution: {
    heading: "Choose a rhythm that feels easy",
    content:
      "For breathing without holds, leave the timer off. Let the next breath in as soon as you’re ready. If counting helps, count slowly as you breathe in and again as you breathe out. Stop counting whenever you like.",
    whyThisPattern:
      "If you prefer a cue to follow, the box breathing timer divides each round into four equal parts. At the standard pace, each part lasts four seconds. The timer cues both pauses, but you can breathe sooner.",
  },
  science: {
    heading: "What can I expect from breathing practice?",
    points: [
      {
        mechanism: "An easy breath is enough",
        explanation:
          "Breathing too deeply or quickly can make you feel lightheaded or tingly. If that happens, pause the timer and return to normal breathing.",
      },
      {
        mechanism: "There’s no deadline to feel calmer",
        explanation:
          "In a study of five minutes of daily practice for a month, people reported less anxiety after both breathing exercises and meditation. The study didn’t establish that a single round of box breathing can stop anxiety.",
      },
    ],
  },
  howTo: {
    steps: [
      {
        name: "Breathe in",
        instruction: "Press play and take a gentle breath as the circle grows.",
      },
      {
        name: "Pause",
        instruction: "Rest briefly with the breath in. Breathe out sooner if you need to.",
      },
      {
        name: "Breathe out",
        instruction: "Let the air flow out as the circle shrinks. Keep your shoulders relaxed.",
      },
      {
        name: "Pause again",
        instruction: "Wait only as long as feels easy before your next breath. That’s one round.",
      },
    ],
    tips: [
      "To try just one round, tap the circle to pause. You can finish before the timer ends.",
      "If a pause makes you want to gasp, leave out both holds or stop the exercise.",
    ],
  },
  references: [
    {
      title: "Breathing exercises for stress",
      source: "NHS",
      url: "https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/",
    },
    {
      title: "Shortness of breath and when to get help",
      source: "NHS",
      url: "https://www.nhs.uk/symptoms/shortness-of-breath/",
    },
    {
      title: "Chest pain and when to get help",
      source: "NHS",
      url: "https://www.nhs.uk/symptoms/chest-pain/",
    },
    {
      title: "Hyperventilation",
      source: "MedlinePlus",
      url: "https://medlineplus.gov/ency/article/003071.htm",
    },
    {
      title: "Brief structured respiration practices enhance mood and reduce physiological arousal",
      source: "Cell Reports Medicine (2023)",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947/",
    },
    {
      title: "Relaxation techniques and safety",
      source: "National Center for Complementary and Integrative Health",
      url: "https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know",
    },
    {
      title: "Getting help for anxiety that affects daily life",
      source: "NHS",
      url: "https://www.nhs.uk/mental-health/conditions/generalised-anxiety-disorder-gad/",
    },
  ],
  faqs: [
    {
      question: "Do I need to hold my breath for four seconds?",
      answer:
        "No. The timer shows one way to practice. If you feel rushed or uncomfortable, breathe naturally without the timer.",
    },
    {
      question: "Can I practice when I’m already calm?",
      answer:
        "Yes. A quiet moment is a good time to find out whether counting, watching the circle or breathing without cues feels easiest.",
    },
    {
      question: "When should I get support for anxiety?",
      answer:
        "If worry is hard to manage or interferes with sleep, work or daily life, talk with a healthcare professional. Breathing practice can complement care. Keep following your treatment plan.",
    },
  ],
  relatedTechnique: {
    slug: "box",
    callToAction: "Learn the box breathing pattern",
  },
  relatedUseCases: [
    { slug: "public-speaking", teaser: "Practice before a presentation" },
    { slug: "travel-anxiety", teaser: "Breathing options while traveling" },
    { slug: "kids", teaser: "Practice together with a child" },
    { slug: "huberman", teaser: "Explore other breathing patterns" },
  ],
  relatedGuides: [
    {
      href: "/for/panic-attacks",
      title: "Breathing for panic attacks",
      teaser: "When to get help and what to try if breathing feels difficult",
    },
    {
      href: "/for/holiday-stress",
      title: "Holiday stress",
      teaser: "Taking a quiet break during a gathering",
    },
    {
      href: "/breathing-exercises-before-surgery",
      title: "Breathing exercises before surgery",
      teaser: "What to discuss with your care team before practicing",
    },
  ],
};

export const metadata = createUseCaseMetadataFromContent(content);

export default function AnxietyPage() {
  return (
    <UseCasePage
      slug={content.slug}
      content={content}
      heroOverlayClassName="pointer-events-none absolute inset-y-0 left-0 z-30 flex w-full flex-col justify-end px-4 pb-20 sm:max-w-[min(36rem,50%_-_7rem)] sm:justify-center sm:px-6 sm:py-20 sm:max-lg:[&_h2]:text-3xl max-sm:[@media(max-height:44rem)]:pb-3 [@media(max-height:35rem)]:relative"
      messageOverrides={{
        "chrome.use-case.why-it-works": "Breathing and anxiety",
        "chrome.use-case.visualizer-description":
          "Follow the circle if you like a steady count. You can also leave the timer off and breathe gently without pauses.",
        "chrome.shared.safety-warning":
          "Stop if you feel dizzy or tingly. Call local emergency services for severe trouble breathing, a tight or heavy chest, or sudden chest pain that won’t go away.",
      }}
    />
  );
}

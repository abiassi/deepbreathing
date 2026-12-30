import sourceContent from "@/i18n/content/bespoke/timer-4-7-8/source.json";
import type { TimerPageContent } from "@/i18n/content/bespoke/timer-4-7-8/types";

import { TimerPage, createTimerMetadataFromContent } from "./timer-page";

const title = "Free 4-7-8 Breathing Timer Online";
const description =
  "Press play to follow the 4-7-8 breathing timer in your browser. One minute fits three rounds at the standard pace. No download or sign-up needed.";
const howToTitle = "How to follow the one-minute timer";
const howToIntro =
  "Choose 1 min and Standard pace for this exercise. Each round takes 19 seconds.";

const content: TimerPageContent = {
  ...sourceContent,
  "metadata.title": title,
  "metadata.description": description,
  "metadata.socialTitle": title,
  "metadata.socialDescription": description,
  "metadata.twitterDescription": description,
  "metadata.imageAlt": title,
  "article.headline": title,
  "article.description": description,
  "hero.title": "Free 4-7-8 breathing timer",
  "hero.intro": "Press play. Inhale for 4, hold for 7 and exhale for 8.",
  updated: "Last updated: December 30, 2026",
  "quickAnswer.title": "How many rounds fit in one minute?",
  "quickAnswer.body":
    "At the standard pace, three rounds take 57 seconds. The cue goes quiet for the last three seconds so you can breathe normally. Four full rounds take 1 minute and 16 seconds.",
  "start.title": "Using the timer",
  "start.body":
    "Tap the circle above to start or pause. Tap the time below it to change the session length. You can practice here without an account.",
  "start.openTimer": "Read the 4-7-8 technique guide",
  "start.fullApp": "Explore the breathing app",
  "settings.title": "Find a comfortable pace",
  "settings.intro": "Open Settings and look under Pace.",
  "settings.sleep.label": "Standard",
  "settings.sleep.body": "uses 4 seconds in, a 7-second hold and 8 seconds out.",
  "settings.anxiety.label": "Easier",
  "settings.anxiety.body": "shortens all three parts together.",
  "settings.beginners.label": "If a hold feels strained,",
  "settings.beginners.body": "let the air out early. Pause the timer to breathe without holds.",
  "settings.lightHeaded.label": "If you feel dizzy,",
  "settings.lightHeaded.body": "stop and return to normal breathing.",
  "settings.instructions": "See the technique step by step →",
  "howTo.name": howToTitle,
  "howTo.description": howToIntro,
  "howTo.steps.0.name": "Get comfortable",
  "howTo.steps.0.text": "Sit with your back supported. Let a breath out before you press play.",
  "howTo.steps.1.name": "Inhale for 4 seconds",
  "howTo.steps.1.text": "Breathe in gently through your nose as the circle grows.",
  "howTo.steps.2.name": "Hold for 7 seconds",
  "howTo.steps.2.text": "Keep your shoulders relaxed. Let the breath out sooner if you need to.",
  "howTo.steps.3.name": "Exhale for 8 seconds",
  "howTo.steps.3.text": "Breathe out slowly through your mouth as the circle shrinks. Avoid pushing.",
  "howTo.steps.4.name": "Follow the next cue",
  "howTo.steps.4.text": "There’s no second hold. If you feel comfortable, follow two more rounds.",
  "howTo.steps.5.name": "Finish at your own pace",
  "howTo.steps.5.text": "When the cues stop, let your breath return to its natural rhythm.",
  "article.whatIs.title": howToTitle,
  "article.whatIs.paragraph1": howToIntro,
  "article.whatIs.paragraph2":
    "A [study of 43 young adults](https://doi.org/10.14814/phy2.15389) measured heart rate and blood pressure after 4-7-8 breathing. It didn’t test how quickly people fell asleep.",
  "article.whatIs.paragraph3.beforeSleep": "For other ways to practice, see the guides to",
  "article.whatIs.paragraph3.betweenLinks": "and",
  "article.whatIs.paragraph3.afterAnxiety": ".",
  "article.comparison.title": "How the rhythms differ",
  "article.comparison.intro": "Compare the patterns at their standard pace.",
  "article.comparison.headers.bestFor": "What to notice",
  "article.comparison.rows.478.bestFor": "One hold after breathing in",
  "article.comparison.rows.478.pattern": "4 in, 7 hold, 8 out",
  "article.comparison.rows.box.bestFor": "A pause after each breath in and out",
  "article.comparison.rows.box.pattern": "4 in, 4 hold, 4 out, 4 hold",
  "article.comparison.rows.coherent.bestFor": "Even breaths without holds",
  "article.comparison.rows.coherent.pattern": "5.5 in, 5.5 out",
  "article.comparison.rows.sigh.bestFor": "Two inhales in a row",
  "article.comparison.rows.sigh.pattern": "2.5 in, 1.5 in, 6 out, 1 pause",
  "article.comparison.bottomLine.label": "Prefer to skip the long hold?",
  "article.comparison.bottomLine.beforeLink":
    "Try [coherent breathing](/breathe/coherent) for a steady rhythm or learn about the",
  "faq.items.0.question": "Can I do four rounds with this timer?",
  "faq.items.0.answer":
    "Yes. Choose 3 min at Standard pace and tap the circle to pause after your fourth exhale. You can stop sooner if you like.",
  "faq.items.1.question": "Do I need to count along?",
  "faq.items.1.answer":
    "No. Follow the circle or the words on screen. To practice quietly, open Settings and choose Off under Sound.",
  "faq.items.2.question": "Why are my counts shorter or longer?",
  "faq.items.2.answer":
    "The pace setting changes the length of every part of a breath. It keeps the 4-7-8 ratio. Choose Standard to return to one second per count.",
  "faq.items.3.question": "Can I use the timer before bed?",
  "faq.items.3.answer":
    "Yes, if the rhythm feels comfortable. You can finish after a single round. If following a timer keeps you alert, put it away and breathe naturally.",
  "features.windDown.title": "Longer exhale",
  "features.windDown.body": "The exhale lasts twice as long as the inhale.",
  "features.adjustable.body": "Pick the length of your session and the pace of each breath separately.",
  "useCases.sleep.title": "Sleep",
  "useCases.sleep.body": "Explore a bedtime breathing routine",
  "useCases.anxiety.title": "Anxiety",
  "useCases.anxiety.body": "Try gentle breathing with or without holds",
  "useCases.bloodPressure.title": "Blood pressure",
  "useCases.bloodPressure.body": "Read about slow breathing and blood pressure",
  "useCases.running.body": "Explore breathing between efforts",
  "techniques.pursedLip.body": "Breathe out slowly through loosely pursed lips.",
  "moreApps.body": "Choose a different pattern or a two-minute exercise.",
  "footer.safety": "Stop if you feel dizzy, tingly or short of breath. Let your breathing return to normal.",
};

export const metadata = createTimerMetadataFromContent(content);

export default function FourSevenEightBreathingTimerMoneyPage() {
  return <TimerPage content={content} />;
}

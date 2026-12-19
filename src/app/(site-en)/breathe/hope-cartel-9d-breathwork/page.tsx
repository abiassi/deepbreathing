import { breathingPageMap, type BreathingPageContent } from "@/data/breathing-pages";

import { PatternPage, createPatternMetadataFromContent } from "../pattern-page";

const source = breathingPageMap["hope-cartel-9d-breathwork"];
const description =
  "Planning a Hope Cartel 9D breathwork session? Check the venue, ticket price and cancellation terms, learn how to assess reviews and allow time for arrival.";

const englishContent: BreathingPageContent = {
  ...source,
  meta: {
    ...source.meta,
    description,
    ogDescription: description,
    twitterDescription: description,
    dateModified: "2026-12-19",
  },
  lineage: "Hope Cartel runs sessions in Australia using the 9D Breathwork format. This guide is independent of the organiser.",
  hero: {
    ...source.hero,
    subtitle: "Reviews, ticket prices and what to check before you book.",
    intro: "Allow about three hours for a group session, plus 15 minutes to check in. Private appointments can vary. Check the address on your ticket, especially if you’re travelling to a Melbourne event.",
  },
  body: [
    {
      heading: "What happens at a Hope Cartel session?",
      content: "A facilitator guides you through breathing exercises with a layered audio track. The three hours in [Hope Cartel’s session FAQ](https://hopecartel.com.au/pages/9d-breathwork-session-faq) cover the whole visit after check-in. They’re not a target for continuous deep breathing. Ask how much time you’ll spend breathing actively, how breaks work and who can help if you feel uncomfortable.",
    },
    {
      heading: "Hope Cartel reviews: what to look for",
      content: "We couldn’t verify enough independent attendee reviews to give a representative rating. When you [look up Hope Cartel reviews](https://www.google.com/maps/search/?api=1&query=Hope+Cartel+Melton+Victoria+Australia), check the date, venue and facilitator. A review of a community hall might tell you about parking. For the session itself, look for a first-hand account of how the facilitator explained the exercise, responded when someone needed a break and helped the group finish.",
    },
    {
      heading: "Ticket prices and locations",
      content: "The [session calendar](https://hopecartel.com.au/#hc-sessions) listed a Melbourne group session at Plumpton Community Centre in Fraser Rise when we checked on 19 December 2026. A private Melbourne appointment had a different address. Select your date and session type, then check the total in Australian dollars, any booking fees and whether you need to bring a mat or headphones. We couldn’t verify a single price that applies across events.",
    },
    {
      heading: "Can you change your booking?",
      content: "Under the [booking policy](https://hopecartel.com.au/#hc-sessions), giving at least 48 hours’ notice lets you reschedule at no charge or take a credit. For a Saturday session at 10 am, that means contacting the organiser by Thursday at 10 am in the same time zone. With less notice you generally lose the fee. The organiser considers documented emergencies individually.",
    },
    {
      heading: "Who should check before booking?",
      content: "Hope Cartel advises against participating during pregnancy or with a heart condition. Read the [session waiver](https://hopecartel.com.au/pages/waiverreadus) before paying. If you have a medical condition or are unsure whether intensive breathing is suitable for you, discuss it with a healthcare professional first.",
    },
    {
      heading: "How the free pacer differs from a session",
      content: "The timer on this page uses a Wim Hof breathing rhythm. A [9D Breathwork session](/breathe/9d-breathwork) includes a facilitator and a recorded soundscape. The timer can show you a breathing rhythm, but it can’t supervise your breathing or reproduce the event.",
    },
  ],
  benefits: [
    { title: "Live guidance", description: "You can ask the facilitator to demonstrate the breathing pattern before you begin." },
    { title: "A choice of formats", description: "Ask about a private appointment if you’d prefer to discuss adjustments away from a group." },
  ],
  practiceTips: [
    { title: "Bring water", description: "Pack a water bottle and wear comfortable clothes." },
    { title: "Check what’s supplied", description: "Confirm the equipment list with the organiser for your venue. Bring a notebook if you want to journal afterwards." },
  ],
  faqs: [
    { question: "What is Hope Cartel?", answer: "Hope Cartel is an Australian organiser of guided 9D Breathwork sessions. It offers group and private appointments." },
    { question: "How long is a Hope Cartel session?", answer: "Allow about three hours plus 15 minutes for arrival and the waiver. For a 10 am start, plan to arrive at 9:45 am and finish around 1 pm. Private sessions can vary." },
    { question: "Where is Hope Cartel based?", answer: "Hope Cartel runs events in Victoria, Australia. Check the suburb and street address on your booking. A Melbourne listing can be in Fraser Rise, and private appointments can use another venue." },
    { question: "How much does a Hope Cartel session cost?", answer: "Check the total for your date and venue in the booking calendar. Compare the price per person for a group ticket with the full cost of a private appointment, including any fees." },
    { question: "What do Hope Cartel reviews say?", answer: "We couldn’t verify a representative sample of independent reviews. Look for recent accounts from people who attended the same type of session and describe the support they received." },
    { question: "Does Hope Cartel run sessions in Perth?", answer: "Check the calendar for a Western Australia listing with a Perth venue and a bookable date before arranging travel. We couldn’t confirm an upcoming Perth session." },
    { question: "Is Hope Cartel breathwork safe for everyone?", answer: "No. The organiser advises against taking part during pregnancy or with a heart condition. Review the waiver and ask a healthcare professional about any concerns before booking." },
  ],
  howTo: {
    totalTime: "About 3 hours plus 15 minutes for check-in",
    difficulty: "intermediate",
    tools: ["Comfortable clothing", "Water bottle", "Optional notebook"],
    supplies: [],
    steps: [
      { name: "Check the event details", instruction: "Confirm the venue, price, cancellation deadline and health requirements before paying." },
      { name: "Arrive 15 minutes early", instruction: "Allow time to check in, complete the waiver and ask how to pause or leave the session." },
      { name: "Follow the facilitator’s instructions", instruction: "Stop and return to normal breathing if you feel dizzy or uncomfortable. Tell the facilitator how you feel." },
    ],
  },
  frequency: "Decide whether to book again after you’ve had time to reflect on your first session.",
  useCases: [
    { name: "Attending for the first time", description: "Ask how the facilitator supports beginners and whether you can opt out of parts of the session." },
    { name: "Choosing between group and private sessions", description: "Compare the group size, time available for questions and total cost." },
  ],
  research: {
    studies: [
      { ...source.research.studies[0], summary: "This review looked at stress and mental health outcomes across different breathing practices. It did not evaluate Hope Cartel sessions or establish the effects of the 9D soundtrack." },
    ],
    safety: [
      "Never practice intensive breathing in water, while driving or while standing. You could faint.",
      "Stop if you feel light-headed, faint or unwell. Tell the facilitator and seek medical help if symptoms persist or are severe.",
    ],
    quotes: [],
  },
  related: [
    { slug: "9d-breathwork", reason: "Learn how the audio and breathing exercises fit together." },
    { slug: "wim-hof", reason: "Read about the breathing rhythm used by the pacer on this page and its safety precautions." },
  ],
};

export const metadata = createPatternMetadataFromContent(englishContent);

export default function HopeCartel9dBreathworkPage() {
  return <PatternPage slug={englishContent.slug} content={englishContent} />;
}

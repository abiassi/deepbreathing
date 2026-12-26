import type { BreathingPageContent } from "@/data/breathing-pages";
import type { BreatheContentLocale } from "./types";

interface BookingFacts {
  overview: string;
  duration: string;
  arrival: string;
  price: string;
  practice: string;
}

// The translation catalogs still mirror the original numeric tokens. Apply the
// operator's current terms to both catalog formats at the page boundary.
const facts: Record<BreatheContentLocale, BookingFacts> = {
  "es-es": {
    overview: "Hope Cartel organiza sesiones de respiración 9D en Australia.",
    duration:
      "Las sesiones suelen durar 3 horas. Las privadas pueden ser más cortas o más largas.",
    arrival: "Llega 15 minutos antes para rellenar los formularios.",
    price:
      "Elige la fecha y el lugar en el calendario de Hope Cartel. Antes de pagar, comprueba el importe total por persona en dólares australianos, incluidos los gastos de reserva.",
    practice:
      "En casa, respira con suavidad siguiendo el ritmo que te resulte cómodo. El temporizador no reproduce una sesión guiada de 9D.",
  },
  "pt-br": {
    overview: "A Hope Cartel organiza sessões de respiração 9D na Austrália.",
    duration:
      "As sessões costumam durar 3 horas. As particulares podem ser mais curtas ou mais longas.",
    arrival: "Chegue 15 minutos antes para preencher os formulários.",
    price:
      "Escolha a data e o local na agenda da Hope Cartel. Antes de pagar, confira o valor total por pessoa em dólares australianos, incluindo as taxas de reserva.",
    practice:
      "Em casa, respire suavemente em um ritmo confortável. O temporizador não reproduz uma sessão guiada de 9D.",
  },
  "fr-fr": {
    overview:
      "Hope Cartel organise des séances de respiration 9D en Australie.",
    duration:
      "Une séance dure généralement 3 heures. Les séances privées peuvent être plus courtes ou plus longues.",
    arrival: "Arrivez 15 minutes en avance pour remplir les formulaires.",
    price:
      "Choisissez la date et le lieu dans le calendrier de Hope Cartel. Avant de payer, vérifiez le montant total par personne en dollars australiens, frais de réservation compris.",
    practice:
      "Chez vous, respirez doucement à votre rythme. Le minuteur ne reproduit pas une séance guidée de respiration 9D.",
  },
  "de-de": {
    overview: "Hope Cartel bietet in Australien 9D-Breathwork-Sitzungen an.",
    duration:
      "Eine Sitzung dauert in der Regel 3 Stunden. Private Termine können kürzer oder länger sein.",
    arrival: "Komm 15 Minuten früher, um die Formulare auszufüllen.",
    price:
      "Wähle im Kalender von Hope Cartel den Ort und den Termin aus. Prüfe vor dem Bezahlen den Gesamtpreis pro Person in australischen Dollar einschließlich der Buchungsgebühren.",
    practice:
      "Atme zu Hause sanft in deinem eigenen Tempo. Der Timer ersetzt keine angeleitete 9D-Sitzung.",
  },
  "ja-jp": {
    overview:
      "Hope Cartel はオーストラリアで9Dブレスワークのセッションを開催しています。",
    duration:
      "通常のセッションは約3時間です。個別セッションの長さはご希望に応じて変わります。",
    arrival: "同意書に記入するため、開始15分前に到着してください。",
    price:
      "Hope Cartel の開催予定から日程と会場を選び、支払い前に予約手数料を含む1人あたりの合計金額を豪ドルで確認してください。",
    practice:
      "自宅では無理のないペースで静かに呼吸しましょう。このタイマーでガイド付きの9Dセッションを再現することはできません。",
  },
  "it-it": {
    overview: "Hope Cartel organizza sessioni di respirazione 9D in Australia.",
    duration:
      "Le sessioni durano di solito 3 ore. Quelle private possono essere più brevi o più lunghe.",
    arrival: "Arriva 15 minuti prima per compilare i moduli.",
    price:
      "Scegli data e luogo nel calendario di Hope Cartel. Prima di pagare, verifica il totale a persona in dollari australiani, comprese le spese di prenotazione.",
    practice:
      "A casa, respira dolcemente al tuo ritmo. Il timer non riproduce una sessione guidata di respirazione 9D.",
  },
  "nl-nl": {
    overview: "Hope Cartel organiseert 9D-ademsessies in Australië.",
    duration:
      "Een sessie duurt meestal 3 uur. Privésessies kunnen korter of langer duren.",
    arrival: "Kom 15 minuten eerder om de formulieren in te vullen.",
    price:
      "Kies de datum en locatie in de agenda van Hope Cartel. Controleer vóór het betalen het totaalbedrag per persoon in Australische dollars, inclusief boekingskosten.",
    practice:
      "Adem thuis rustig in je eigen tempo. De timer bootst geen begeleide 9D-sessie na.",
  },
  "pl-pl": {
    overview: "Hope Cartel organizuje w Australii sesje oddechowe 9D.",
    duration:
      "Sesja trwa zwykle 3 godziny. Sesje indywidualne mogą być krótsze lub dłuższe.",
    arrival: "Przyjdź 15 minut wcześniej, aby wypełnić formularze.",
    price:
      "Wybierz datę i miejsce w kalendarzu Hope Cartel. Przed zapłatą sprawdź łączną cenę za osobę w dolarach australijskich wraz z opłatami za rezerwację.",
    practice:
      "W domu oddychaj spokojnie we własnym tempie. Minutnik nie odtwarza sesji 9D z prowadzącym.",
  },
  "sv-se": {
    overview: "Hope Cartel anordnar 9D-andningspass i Australien.",
    duration:
      "Ett pass tar vanligtvis 3 timmar. Privata pass kan vara kortare eller längre.",
    arrival: "Kom 15 minuter tidigare för att fylla i formulären.",
    price:
      "Välj datum och plats i Hope Cartels kalender. Kontrollera totalpriset per person i australiska dollar inklusive bokningsavgifter innan du betalar.",
    practice:
      "Andas lugnt i din egen takt hemma. Timern återskapar inte ett guidat 9D-pass.",
  },
};

export function withBookingFacts(
  page: BreathingPageContent,
  locale: BreatheContentLocale,
): BreathingPageContent {
  const copy = facts[locale];
  const [intro, session, price, reviews, technique, practice] = page.body;
  const [about, location, cost, ...otherQuestions] = page.faqs;
  const [book, prepare, arrive] = page.howTo.steps;
  return {
    ...page,
    body: [
      intro,
      {
        ...session,
        content: `${copy.duration} ${copy.arrival} [Hope Cartel FAQ](https://hopecartel.com.au/pages/9d-breathwork-session-faq)`,
      },
      {
        ...price,
        content: copy.price.replace(
          "Hope Cartel",
          "[Hope Cartel](https://hopecartel.com.au/#hc-sessions)",
        ),
      },
      reviews,
      technique,
      { ...practice, content: copy.practice },
    ],
    faqs: [
      { ...about, answer: `${copy.overview} ${copy.duration}` },
      location,
      { ...cost, answer: copy.price },
      ...otherQuestions,
    ],
    howTo: {
      ...page.howTo,
      totalTime: copy.duration,
      steps: [
        { ...book, instruction: copy.price },
        prepare,
        { name: arrive.name, instruction: copy.arrival },
      ],
    },
    benefits: page.benefits.slice(1),
    related: page.related.filter(({ slug }) => slug !== "wim-hof"),
    research: {
      ...page.research,
      studies: page.research.studies.filter(
        ({ url }) => !url?.includes("PMC10936795"),
      ),
    },
  };
}

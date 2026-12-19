import type { LocaleCode } from "@/i18n";

interface PlayCopy {
  badgeAlt: string;
  dualTitle: string;
  androidTitle: string;
  handoffBody: string;
}

export const playCopy: Record<LocaleCode, PlayCopy> = {
  "en-US": {
    badgeAlt: "Get it on Google Play",
    dualTitle: "Available on iOS and Android",
    androidTitle: "Available on Android",
    handoffBody: "Practice offline with the free Android app. Follow gentle sounds and vibrations in full screen, without an account.",
  },
  "es-ES": {
    badgeAlt: "Disponible en Google Play",
    dualTitle: "Disponible en iOS y Android",
    androidTitle: "Disponible en Android",
    handoffBody: "Practica sin conexión con la app gratuita para Android. Sigue los sonidos y las vibraciones suaves a pantalla completa, sin crear una cuenta.",
  },
  "pt-BR": {
    badgeAlt: "Disponível no Google Play",
    dualTitle: "Disponível para iOS e Android",
    androidTitle: "Disponível para Android",
    handoffBody: "Pratique offline com o app gratuito para Android. Siga os sons e as vibrações suaves em tela cheia, sem criar uma conta.",
  },
  "fr-FR": {
    badgeAlt: "Disponible sur Google Play",
    dualTitle: "Disponible sur iOS et Android",
    androidTitle: "Disponible sur Android",
    handoffBody: "Avec l’appli gratuite pour Android, respirez hors ligne en plein écran, au rythme de sons et de vibrations douces, sans créer de compte.",
  },
  "de-DE": {
    badgeAlt: "Jetzt bei Google Play",
    dualTitle: "Für iOS und Android verfügbar",
    androidTitle: "Für Android verfügbar",
    handoffBody: "Übe mit der kostenlosen Android-App offline im Vollbild. Sanfte Töne und Vibrationen geben den Rhythmus vor. Du brauchst kein Konto.",
  },
  "ja-JP": {
    badgeAlt: "Google Play で手に入れよう",
    dualTitle: "iOS と Android で利用できます",
    androidTitle: "Android で利用できます",
    handoffBody: "無料の Android アプリなら、やさしい音と振動に合わせて、オフラインでも全画面で練習できます。アカウントは不要です。",
  },
  "it-IT": {
    badgeAlt: "Disponibile su Google Play",
    dualTitle: "Disponibile per iOS e Android",
    androidTitle: "Disponibile per Android",
    handoffBody: "Esercitati offline con l’app gratuita per Android. Segui i suoni e le vibrazioni delicate a schermo intero, senza creare un account.",
  },
  "nl-NL": {
    badgeAlt: "Ontdek het op Google Play",
    dualTitle: "Beschikbaar voor iOS en Android",
    androidTitle: "Beschikbaar voor Android",
    handoffBody: "Oefen offline met de gratis Android-app. Volg zachte geluiden en trillingen op volledig scherm, zonder account.",
  },
  "pl-PL": {
    badgeAlt: "Pobierz z Google Play",
    dualTitle: "Na iOS i Androida",
    androidTitle: "Na Androida",
    handoffBody: "Ćwicz offline w bezpłatnej aplikacji na Androida. Oddychaj w rytmie łagodnych dźwięków i wibracji na pełnym ekranie, bez zakładania konta.",
  },
  "sv-SE": {
    badgeAlt: "Ladda ned på Google Play",
    dualTitle: "Finns för iOS och Android",
    androidTitle: "Finns för Android",
    handoffBody: "Öva offline med den kostnadsfria Android-appen. Följ mjuka ljud och vibrationer i helskärmsläge utan att skapa ett konto.",
  },
};

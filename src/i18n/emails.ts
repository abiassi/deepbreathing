import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  getLocaleConfig,
  resolveLocaleCode,
  type LocaleCode,
} from "./index";

function matchEmailLocale(languageTag: string | null): LocaleCode | null {
  const locale =
    resolveLocaleCode(languageTag) ??
    resolveLocaleCode(languageTag?.split(/[-_]/, 1)[0]);
  return locale && SUPPORTED_LOCALES.includes(locale) ? locale : null;
}

export function resolveEmailLocale(request?: Request): LocaleCode {
  const explicitLocale = matchEmailLocale(
    request?.headers.get("x-dbe-locale") ?? null,
  );
  if (explicitLocale) return explicitLocale;

  const preferences = request?.headers.get("accept-language")?.split(",") ?? [];
  const preferred = preferences
    .map((preference) => {
      const [tag, weight] = preference.trim().split(/\s*;\s*/, 2);
      const quality =
        weight === undefined
          ? 1
          : Number(/^q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?|\.\d{1,3})$/i.exec(weight)?.[1]);
      return { locale: matchEmailLocale(tag), quality };
    })
    .filter(({ locale, quality }) => locale && quality > 0)
    .sort((a, b) => b.quality - a.quality);

  return preferred[0]?.locale ?? DEFAULT_LOCALE;
}

type AccountDeletionCopy = {
  subject: string;
  instructions: string;
  action: string;
  appleNote: string;
  ignoreNote: string;
};

const accountDeletionCopy: Record<LocaleCode, AccountDeletionCopy> = {
  "en-US": {
    subject: "Confirm account deletion",
    instructions: "Use this link to permanently delete your Deep Breathing Exercises account and synced practice data:",
    action: "Delete my account",
    appleNote: "If you used Sign in with Apple, you can also remove Deep Breathing Exercises from your Apple ID settings after deletion.",
    ignoreNote: "If you did not request this, ignore this email and your account will remain intact.",
  },
  "es-ES": {
    subject: "Confirma la eliminación de tu cuenta",
    instructions: "Usa este enlace para eliminar de forma permanente tu cuenta de Deep Breathing Exercises y los datos de práctica sincronizados:",
    action: "Eliminar mi cuenta",
    appleNote: "Si usaste Iniciar sesión con Apple, también puedes eliminar Deep Breathing Exercises de los ajustes de tu cuenta de Apple después de eliminar tu cuenta.",
    ignoreNote: "Si no has solicitado la eliminación, ignora este correo y tu cuenta seguirá intacta.",
  },
  "pt-BR": {
    subject: "Confirme a exclusão da sua conta",
    instructions: "Use este link para excluir permanentemente sua conta do Deep Breathing Exercises e seus dados de prática sincronizados:",
    action: "Excluir minha conta",
    appleNote: "Se você usou Iniciar Sessão com a Apple, também pode remover o Deep Breathing Exercises dos ajustes da sua Conta Apple após a exclusão.",
    ignoreNote: "Se você não solicitou a exclusão, ignore este e-mail e sua conta será mantida.",
  },
  "fr-FR": {
    subject: "Confirmez la suppression de votre compte",
    instructions: "Utilisez ce lien pour supprimer définitivement votre compte Deep Breathing Exercises et vos données de pratique synchronisées :",
    action: "Supprimer mon compte",
    appleNote: "Si vous avez utilisé Connexion avec Apple, vous pouvez également retirer Deep Breathing Exercises des réglages de votre compte Apple après la suppression.",
    ignoreNote: "Si vous n’avez pas demandé cette suppression, ignorez cet e-mail et votre compte restera intact.",
  },
  "de-DE": {
    subject: "Bestätige die Löschung deines Kontos",
    instructions: "Über diesen Link kannst du dein Konto bei Deep Breathing Exercises und deine synchronisierten Übungsdaten dauerhaft löschen:",
    action: "Mein Konto löschen",
    appleNote: "Wenn du „Mit Apple anmelden“ verwendet hast, kannst du Deep Breathing Exercises nach der Löschung auch aus den Einstellungen deines Apple Accounts entfernen.",
    ignoreNote: "Wenn du die Löschung nicht angefordert hast, ignoriere diese E-Mail. Dein Konto bleibt bestehen.",
  },
  "ja-JP": {
    subject: "アカウント削除の確認",
    instructions: "以下のリンクから、Deep Breathing Exercises のアカウントと同期済みの練習データを完全に削除できます。",
    action: "アカウントを削除する",
    appleNote: "「Appleでサインイン」を利用した場合は、削除後に Apple Account の設定から Deep Breathing Exercises を削除することもできます。",
    ignoreNote: "削除をリクエストしていない場合は、このメールを無視してください。アカウントはそのまま残ります。",
  },
  "it-IT": {
    subject: "Conferma l’eliminazione del tuo account",
    instructions: "Usa questo link per eliminare definitivamente il tuo account Deep Breathing Exercises e i dati di pratica sincronizzati:",
    action: "Elimina il mio account",
    appleNote: "Se hai usato Accedi con Apple, dopo l’eliminazione puoi anche rimuovere Deep Breathing Exercises dalle impostazioni del tuo Apple Account.",
    ignoreNote: "Se non hai richiesto l’eliminazione, ignora questa email e il tuo account resterà intatto.",
  },
  "nl-NL": {
    subject: "Bevestig de verwijdering van je account",
    instructions: "Gebruik deze link om je Deep Breathing Exercises-account en je gesynchroniseerde oefengegevens definitief te verwijderen:",
    action: "Mijn account verwijderen",
    appleNote: "Als je ‘Log in met Apple’ hebt gebruikt, kun je Deep Breathing Exercises na de verwijdering ook uit de instellingen van je Apple Account verwijderen.",
    ignoreNote: "Als je niet om verwijdering hebt gevraagd, kun je deze e-mail negeren. Je account blijft dan behouden.",
  },
  "pl-PL": {
    subject: "Potwierdź usunięcie konta",
    instructions: "Użyj tego linku, aby trwale usunąć konto Deep Breathing Exercises i zsynchronizowane dane ćwiczeń:",
    action: "Usuń moje konto",
    appleNote: "Jeśli korzystasz z funkcji „Zaloguj się przez Apple”, po usunięciu konta możesz też usunąć Deep Breathing Exercises w ustawieniach konta Apple.",
    ignoreNote: "Jeśli nie prosisz o usunięcie konta, zignoruj tę wiadomość. Twoje konto pozostanie bez zmian.",
  },
  "sv-SE": {
    subject: "Bekräfta att du vill radera ditt konto",
    instructions: "Använd den här länken för att permanent radera ditt konto hos Deep Breathing Exercises och dina synkroniserade övningsdata:",
    action: "Radera mitt konto",
    appleNote: "Om du använde Logga in med Apple kan du även ta bort Deep Breathing Exercises från inställningarna för ditt Apple-konto efter raderingen.",
    ignoreNote: "Om du inte har begärt att kontot ska raderas kan du ignorera det här mejlet. Ditt konto finns då kvar.",
  },
};

function escapeEmailHTML(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

export function renderAccountDeletionEmail(
  locale: LocaleCode,
  confirmationURL: string,
): { subject: string; html: string } {
  const { htmlLang, direction } = getLocaleConfig(locale);
  const copy = accountDeletionCopy[locale];

  return {
    subject: copy.subject,
    html: `<div lang="${htmlLang}" dir="${direction}" style="font-family: system-ui, -apple-system, sans-serif; max-width: 400px; margin: 0 auto; padding: 40px 20px; color: #333;">
  <p style="font-size: 16px; line-height: 1.7;">${copy.instructions}</p>
  <a href="${escapeEmailHTML(confirmationURL)}" style="display: inline-block; background: #7a2f24; color: white; padding: 12px 24px; border-radius: 12px; text-decoration: none; font-weight: 600; margin: 12px 0;">${copy.action}</a>
  <p style="font-size: 13px; color: #777; margin-top: 20px;">${copy.appleNote}</p>
  <p style="font-size: 13px; color: #777; margin-top: 20px;">${copy.ignoreNote}</p>
</div>`,
  };
}

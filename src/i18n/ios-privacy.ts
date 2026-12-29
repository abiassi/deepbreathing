import type { Metadata } from "next";
import { createElement as h } from "react";

import { localizePathname, type LocaleCode } from "@/i18n";

interface PrivacySection {
  heading: string;
  paragraphs: readonly string[];
}

interface IosPrivacyCopy {
  title: string;
  updated: string;
  scope: string;
  sections: readonly PrivacySection[];
  website: { heading: string; text: string; label: string };
  contact: { heading: string; text: string };
}

const policy: Record<LocaleCode, IosPrivacyCopy> = {
  "en-US": {
    title: "Deep Breathing for iOS: Privacy Policy",
    updated: "Last updated December 27, 2026.",
    scope: "This policy applies to the Deep Breathing: Calm & Sleep iOS app, version 1.0.1 and later.",
    sections: [
      { heading: "Guest practice", paragraphs: [
        "You can use the breathing exercises without an account. Guest practice history, totals, and settings stay on your device until you choose to sign in.",
      ] },
      { heading: "Optional accounts and practice sync", paragraphs: [
        "If you sign in with Apple or Google, we receive your account identifier, email address, and any name the provider shares. We store your practice history, totals, streak days, and settings to sync your practice between your phone and the website.",
      ] },
      { heading: "No usage analytics or tracking", paragraphs: [
        "The iOS app does not collect usage analytics, create analytics identifiers, or send analytics events to Google Analytics. The app removes any analytics identifier and analytics preference saved by an earlier version.",
        "We do not track you across other companies' apps or websites. The app does not ask for tracking permission. We do not use the advertising identifier (IDFA) or advertising attribution, combine your app data with third-party data for advertising, share your data with data brokers, or sell your personal information.",
      ] },
      { heading: "How we use and share account data", paragraphs: [
        "We use account and synced practice data for authentication, practice sync, account management, and support. Service providers help us run authentication, email, hosting, and database storage. Apple or Google handles sign-in when you choose that provider. We do not use breathing data for advertising.",
      ] },
      { heading: "Device features", paragraphs: [
        "Audio and haptics play on your device. The app does not use the microphone, precise location, contacts, or photos. On iOS, you can opt in to save completed sessions as Mindful Minutes in Apple Health. We never read Health data. Daily reminders and their exercise settings stay on your device. We ask for permission only when you turn on Apple Health or save a reminder in the app’s settings. You can turn either feature off there.",
      ] },
      { heading: "Your choices and deletion", paragraphs: [
        "Sign-in is optional. To delete your account, open the account menu and choose Delete account. Confirm deletion through the email link we send. After confirmation, we delete the account and synced practice data. Delete the app to remove local practice data.",
      ] },
    ],
    website: { heading: "Websites and external links", text: "The website and external pages have their own privacy practices. The {link} describes website data use.", label: "website privacy policy" },
    contact: { heading: "Contact", text: "For privacy questions, email {link}." },
  },
  "es-ES": {
    title: "Política de privacidad de Deep Breathing para iOS",
    updated: "Última actualización el 27 de diciembre de 2026.",
    scope: "Esta política se aplica a la aplicación Deep Breathing: Calm & Sleep para iOS, a partir de la versión 1.0.1.",
    sections: [
      { heading: "Práctica sin cuenta", paragraphs: [
        "Puedes usar los ejercicios de respiración sin una cuenta. El historial, los totales y los ajustes de tu práctica como invitado se quedan en tu dispositivo hasta que decidas iniciar sesión.",
      ] },
      { heading: "Cuenta opcional y sincronización de la práctica", paragraphs: [
        "Si inicias sesión con Apple o Google, recibimos el identificador de tu cuenta, tu dirección de correo electrónico y el nombre que comparta el proveedor. Guardamos el historial, los totales, los días de práctica consecutivos y los ajustes para sincronizar tu práctica entre el móvil y el sitio web.",
      ] },
      { heading: "Sin análisis de uso ni seguimiento", paragraphs: [
        "La aplicación para iOS no recopila datos de uso con fines analíticos, no crea identificadores de análisis ni envía eventos a Google Analytics. La aplicación elimina los identificadores y las preferencias de análisis que haya guardado una versión anterior.",
        "No hacemos un seguimiento de tu actividad en aplicaciones ni sitios web de otras empresas. La aplicación no solicita permiso para rastrearte. No usamos el identificador publicitario (IDFA) ni la atribución publicitaria. Tampoco combinamos tus datos de la aplicación con datos de terceros para fines publicitarios, los compartimos con intermediarios de datos ni vendemos tu información personal.",
      ] },
      { heading: "Cómo usamos y compartimos los datos de la cuenta", paragraphs: [
        "Usamos los datos de la cuenta y de la práctica sincronizada para la autenticación, la sincronización de la práctica, la gestión de la cuenta y la asistencia. Nuestros proveedores nos ayudan con la autenticación, el correo electrónico, el alojamiento y el almacenamiento en bases de datos. Apple o Google gestiona el inicio de sesión si eliges su servicio. No usamos los datos de respiración con fines publicitarios.",
      ] },
      { heading: "Funciones del dispositivo", paragraphs: [
        "El audio y la respuesta háptica se reproducen en tu dispositivo. La aplicación no usa el micrófono, la ubicación precisa, los contactos ni las fotos. En iOS puedes guardar las sesiones completadas como minutos de atención plena en Salud de Apple. Nunca leemos datos de Salud. Los recordatorios diarios y sus ajustes de ejercicio se quedan en tu dispositivo. Solo solicitamos permiso cuando activas Salud o guardas un recordatorio en los ajustes de la app. Allí puedes desactivar cada función.",
      ] },
      { heading: "Tus opciones y cómo eliminar tus datos", paragraphs: [
        "Iniciar sesión es opcional. Para eliminar tu cuenta, abre el menú de la cuenta y elige «Eliminar cuenta». Confirma la eliminación mediante el enlace que te enviamos por correo electrónico. Tras la confirmación, eliminamos la cuenta y los datos de práctica sincronizados. Borra la aplicación para eliminar los datos de práctica guardados en el dispositivo.",
      ] },
    ],
    website: { heading: "Sitios web y enlaces externos", text: "El sitio web y las páginas externas tienen sus propias prácticas de privacidad. La {link} explica cómo se usan los datos en el sitio web.", label: "política de privacidad del sitio web" },
    contact: { heading: "Contacto", text: "Si tienes preguntas sobre privacidad, escribe a {link}." },
  },
  "pt-BR": {
    title: "Política de privacidade do Deep Breathing para iOS",
    updated: "Última atualização em 27 de dezembro de 2026.",
    scope: "Esta política se aplica ao aplicativo Deep Breathing: Calm & Sleep para iOS a partir da versão 1.0.1.",
    sections: [
      { heading: "Prática sem conta", paragraphs: [
        "Você pode fazer os exercícios de respiração sem criar uma conta. O histórico, os totais e as configurações da prática sem conta ficam no seu dispositivo até você decidir entrar.",
      ] },
      { heading: "Conta opcional e sincronização da prática", paragraphs: [
        "Se você entrar com a Apple ou o Google, recebemos o identificador da sua conta, seu endereço de e-mail e o nome que o provedor compartilhar. Guardamos o histórico, os totais, os dias seguidos de prática e as configurações para sincronizar sua prática entre o celular e o site.",
      ] },
      { heading: "Sem análise de uso nem rastreamento", paragraphs: [
        "O app para iOS não coleta dados de análise de uso, não cria identificadores de análise nem envia eventos ao Google Analytics. O app apaga os identificadores e as preferências de análise salvos por versões anteriores.",
        "Não rastreamos você em apps nem em sites de outras empresas. O app não pede permissão para rastrear você. Não usamos o identificador de publicidade (IDFA) nem atribuição de publicidade. Também não combinamos seus dados do app com dados de terceiros para publicidade, não os compartilhamos com corretores de dados e não vendemos suas informações pessoais.",
      ] },
      { heading: "Como usamos e compartilhamos os dados da conta", paragraphs: [
        "Usamos os dados da conta e da prática sincronizada para autenticação, sincronização da prática, gerenciamento da conta e suporte. Prestadores de serviço nos ajudam com autenticação, e-mail, hospedagem e armazenamento em banco de dados. A Apple ou o Google gerencia o login quando você escolhe esse provedor. Não usamos dados de respiração para publicidade.",
      ] },
      { heading: "Recursos do dispositivo", paragraphs: [
        "O áudio e o feedback tátil são reproduzidos no seu dispositivo. O app não usa o microfone, a localização precisa, os contatos nem as fotos. No iOS, você pode salvar sessões concluídas como minutos de atenção plena no Saúde da Apple. Nunca lemos dados do Saúde. Os lembretes diários e os ajustes dos exercícios ficam no dispositivo. Só pedimos permissão quando você ativa o Saúde ou salva um lembrete nos ajustes do app. Você pode desativar cada função ali.",
      ] },
      { heading: "Suas opções e exclusão de dados", paragraphs: [
        "Entrar é opcional. Para excluir sua conta, abra o menu da conta e escolha “Excluir conta”. Confirme a exclusão pelo link que enviamos por e-mail. Após a confirmação, excluímos a conta e os dados de prática sincronizados. Apague o app para remover os dados de prática salvos no dispositivo.",
      ] },
    ],
    website: { heading: "Sites e links externos", text: "O site e as páginas externas têm suas próprias práticas de privacidade. A {link} explica como o site usa os dados.", label: "política de privacidade do site" },
    contact: { heading: "Contato", text: "Para perguntas sobre privacidade, escreva para {link}." },
  },
  "fr-FR": {
    title: "Politique de confidentialité de Deep Breathing pour iOS",
    updated: "Dernière mise à jour le 27 décembre 2026.",
    scope: "Cette politique s’applique à l’application Deep Breathing: Calm & Sleep pour iOS à partir de la version 1.0.1.",
    sections: [
      { heading: "Pratique sans compte", paragraphs: [
        "Vous pouvez faire les exercices de respiration sans compte. L’historique, les totaux et les réglages de votre pratique sans compte restent sur votre appareil jusqu’à ce que vous décidiez de vous connecter.",
      ] },
      { heading: "Compte facultatif et synchronisation de la pratique", paragraphs: [
        "Si vous vous connectez avec Apple ou Google, nous recevons l’identifiant de votre compte, votre adresse e-mail et le nom que le fournisseur nous communique. Nous conservons l’historique, les totaux, les jours consécutifs de pratique et les réglages afin de synchroniser votre pratique entre votre téléphone et le site web.",
      ] },
      { heading: "Pas de statistiques d’utilisation ni de suivi", paragraphs: [
        "L’application iOS ne collecte pas de données statistiques d’utilisation, ne crée aucun identifiant analytique et n’envoie aucun événement à Google Analytics. Elle efface les identifiants et les préférences d’analyse enregistrés par une version antérieure.",
        "Nous ne suivons pas votre activité sur les applications ou les sites d’autres entreprises. L’application ne demande aucune autorisation de suivi. Nous n’utilisons ni l’identifiant publicitaire (IDFA) ni l’attribution publicitaire. Nous ne combinons pas vos données d’application avec des données de tiers à des fins publicitaires. Nous ne les communiquons pas à des courtiers en données et ne vendons pas vos informations personnelles.",
      ] },
      { heading: "Utilisation et partage des données du compte", paragraphs: [
        "Nous utilisons les données du compte et de la pratique synchronisée pour l’authentification, la synchronisation, la gestion du compte et l’assistance. Des prestataires nous aident à assurer l’authentification, l’envoi d’e-mails, l’hébergement et le stockage en base de données. Apple ou Google gère votre connexion si vous choisissez ce fournisseur. Nous n’utilisons pas les données de respiration à des fins publicitaires.",
      ] },
      { heading: "Fonctions de l’appareil", paragraphs: [
        "Les sons et les vibrations sont produits sur votre appareil. L’application n’utilise ni le micro, ni la localisation précise, ni les contacts, ni les photos. Sur iOS, vous pouvez enregistrer vos séances terminées en minutes de pleine conscience dans Santé d’Apple. Nous ne lisons jamais les données de Santé. Les rappels quotidiens et les réglages associés restent sur votre appareil. Nous demandons votre autorisation uniquement quand vous activez Santé ou enregistrez un rappel dans les réglages de l’app. Vous pouvez y désactiver chaque fonction.",
      ] },
      { heading: "Vos choix et la suppression de vos données", paragraphs: [
        "La connexion est facultative. Pour supprimer votre compte, ouvrez le menu du compte et choisissez « Supprimer le compte ». Confirmez la suppression à l’aide du lien que nous vous envoyons par e-mail. Après confirmation, nous supprimons le compte et les données de pratique synchronisées. Supprimez l’application pour effacer les données de pratique stockées sur l’appareil.",
      ] },
    ],
    website: { heading: "Sites web et liens externes", text: "Le site web et les pages externes ont leurs propres pratiques de confidentialité. La {link} décrit l’utilisation des données sur le site.", label: "politique de confidentialité du site web" },
    contact: { heading: "Contact", text: "Pour toute question sur la confidentialité, écrivez à {link}." },
  },
  "de-DE": {
    title: "Datenschutzerklärung für Deep Breathing für iOS",
    updated: "Zuletzt aktualisiert am 27. Dezember 2026.",
    scope: "Diese Datenschutzerklärung gilt für die iOS-App Deep Breathing: Calm & Sleep ab Version 1.0.1.",
    sections: [
      { heading: "Üben ohne Konto", paragraphs: [
        "Du kannst die Atemübungen ohne Konto nutzen. Dein Übungsverlauf, die Gesamtwerte und Einstellungen bleiben auf deinem Gerät, bis du dich anmeldest.",
      ] },
      { heading: "Freiwilliges Konto und Synchronisierung", paragraphs: [
        "Wenn du dich mit Apple oder Google anmeldest, erhalten wir deine Kontokennung, deine E-Mail-Adresse und den Namen, den der Anbieter gegebenenfalls übermittelt. Wir speichern deinen Übungsverlauf, die Gesamtwerte, aufeinanderfolgende Übungstage und Einstellungen, um deine Übungen zwischen deinem Smartphone und der Website zu synchronisieren.",
      ] },
      { heading: "Keine Nutzungsanalyse und kein Tracking", paragraphs: [
        "Die iOS-App erfasst keine Nutzungsanalysedaten, erstellt keine Analysekennungen und sendet keine Analyseereignisse an Google Analytics. Sie entfernt Analysekennungen und Analyse-Einstellungen, die eine frühere Version gespeichert hat.",
        "Wir verfolgen deine Aktivitäten nicht über Apps oder Websites anderer Unternehmen hinweg. Die App fragt nicht nach einer Tracking-Erlaubnis. Wir verwenden weder die Werbekennung (IDFA) noch Werbeattribution. Wir verknüpfen deine App-Daten nicht zu Werbezwecken mit Daten Dritter, geben sie nicht an Datenbroker weiter und verkaufen deine personenbezogenen Daten nicht.",
      ] },
      { heading: "Nutzung und Weitergabe von Kontodaten", paragraphs: [
        "Wir verwenden Konto- und synchronisierte Übungsdaten für die Authentifizierung, die Synchronisierung der Übungen, die Kontoverwaltung und den Support. Dienstleister unterstützen uns bei Authentifizierung, E-Mail, Hosting und Datenbankspeicherung. Wenn du dich über Apple oder Google anmeldest, übernimmt der gewählte Anbieter die Anmeldung. Wir nutzen keine Atemdaten für Werbung.",
      ] },
      { heading: "Gerätefunktionen", paragraphs: [
        "Töne und haptisches Feedback werden auf deinem Gerät ausgegeben. Die App verwendet weder das Mikrofon noch den genauen Standort, Kontakte oder Fotos. Unter iOS kannst du abgeschlossene Übungen als Achtsamkeitsminuten in Apple Health speichern. Wir lesen keine Health-Daten. Tägliche Erinnerungen und die zugehörigen Übungseinstellungen bleiben auf deinem Gerät. Wir fragen nur dann um Erlaubnis, wenn du in den App-Einstellungen Apple Health aktivierst oder eine Erinnerung speicherst. Dort kannst du beide Funktionen einzeln deaktivieren.",
      ] },
      { heading: "Deine Wahlmöglichkeiten und das Löschen von Daten", paragraphs: [
        "Die Anmeldung ist freiwillig. Um dein Konto zu löschen, öffne das Kontomenü und wähle „Konto löschen“. Bestätige die Löschung über den Link in der E-Mail, die wir dir schicken. Nach der Bestätigung löschen wir das Konto und die synchronisierten Übungsdaten. Lösche die App, um die lokal gespeicherten Übungsdaten zu entfernen.",
      ] },
    ],
    website: { heading: "Websites und externe Links", text: "Für die Website und externe Seiten gelten eigene Datenschutzpraktiken. Die {link} erklärt, wie Daten auf der Website verwendet werden.", label: "Datenschutzerklärung der Website" },
    contact: { heading: "Kontakt", text: "Bei Fragen zum Datenschutz schreibe an {link}." },
  },
  "ja-JP": {
    title: "Deep Breathing iOS版のプライバシーポリシー",
    updated: "最終更新日：2026年12月27日",
    scope: "このポリシーは、iOSアプリ「Deep Breathing: Calm & Sleep」のバージョン1.0.1以降に適用されます。",
    sections: [
      { heading: "アカウントを使わない場合", paragraphs: [
        "呼吸エクササイズはアカウントなしで利用できます。ゲストとして利用したときの練習履歴、合計値、設定は、ご自身でサインインするまで端末内に保存されます。",
      ] },
      { heading: "任意のアカウントと練習データの同期", paragraphs: [
        "AppleまたはGoogleでサインインすると、アカウント識別子、メールアドレス、およびプロバイダから共有された場合は氏名を受け取ります。スマートフォンとウェブサイトの間で練習データを同期するため、練習履歴、合計値、連続練習日数、設定を保存します。",
      ] },
      { heading: "利用状況の分析とトラッキングは行いません", paragraphs: [
        "iOS版アプリは利用状況の分析データを収集せず、分析用の識別子を作成せず、Google Analyticsに分析イベントを送信しません。以前のバージョンが保存した分析用の識別子や分析に関する設定は、アプリが削除します。",
        "他社のアプリやウェブサイトをまたいで利用者を追跡することはありません。アプリはトラッキングの許可を求めません。広告識別子（IDFA）や広告アトリビューションは使用しません。広告目的でアプリ内のデータを第三者のデータと組み合わせること、データブローカーとデータを共有すること、個人情報を販売することもありません。",
      ] },
      { heading: "アカウントデータの利用と共有", paragraphs: [
        "アカウントデータと同期済みの練習データは、認証、練習データの同期、アカウント管理、サポートのために使用します。認証、メール、ホスティング、データベースへの保存にはサービス提供事業者の協力を得ています。AppleまたはGoogleを選んだ場合、サインインは選択したプロバイダが処理します。呼吸データを広告に使用することはありません。",
      ] },
      { heading: "端末の機能", paragraphs: [
        "音声と触覚フィードバックはお使いの端末で再生されます。アプリはマイク、正確な位置情報、連絡先、写真を使用しません。iOSでは、希望する場合に完了したセッションをヘルスケアにマインドフル時間として記録できます。ヘルスケアのデータは読み取りません。毎日のリマインダーと該当する呼吸法の設定は端末内に保存されます。アプリの設定でヘルスケアをオンにするか、リマインダーを保存したときにのみ許可を求めます。どちらの機能も同じ画面でオフにできます。",
      ] },
      { heading: "利用者の選択とデータの削除", paragraphs: [
        "サインインは任意です。アカウントを削除するには、アカウントメニューを開き、「アカウントを削除」を選びます。送信されたメールのリンクから削除を確定してください。確定後、アカウントと同期済みの練習データを削除します。端末に保存された練習データを消すには、アプリを削除してください。",
      ] },
    ],
    website: { heading: "ウェブサイトと外部リンク", text: "ウェブサイトや外部ページでは、それぞれ独自のプライバシー方針が適用されます。ウェブサイトでのデータの取り扱いについては、{link}をご覧ください。", label: "ウェブサイトのプライバシーポリシー" },
    contact: { heading: "お問い合わせ", text: "プライバシーに関するご質問は、{link}までメールでお問い合わせください。" },
  },
  "it-IT": {
    title: "Informativa sulla privacy di Deep Breathing per iOS",
    updated: "Ultimo aggiornamento il 27 dicembre 2026.",
    scope: "Questa informativa si applica all’app Deep Breathing: Calm & Sleep per iOS dalla versione 1.0.1 in poi.",
    sections: [
      { heading: "Pratica senza account", paragraphs: [
        "Puoi fare gli esercizi di respirazione senza un account. La cronologia, i totali e le impostazioni della pratica come ospite restano sul tuo dispositivo finché non decidi di accedere.",
      ] },
      { heading: "Account facoltativo e sincronizzazione della pratica", paragraphs: [
        "Se accedi con Apple o Google, riceviamo l’identificativo del tuo account, il tuo indirizzo email e l’eventuale nome che il fornitore condivide con noi. Salviamo la cronologia, i totali, i giorni consecutivi di pratica e le impostazioni per sincronizzare la tua pratica tra il telefono e il sito web.",
      ] },
      { heading: "Nessuna analisi di utilizzo né tracciamento", paragraphs: [
        "L’app per iOS non raccoglie dati di analisi sull’utilizzo, non crea identificativi di analisi e non invia eventi a Google Analytics. L’app elimina gli identificativi e le preferenze di analisi salvati da una versione precedente.",
        "Non tracciamo la tua attività tra app o siti web di altre aziende. L’app non chiede il permesso di tracciarti. Non utilizziamo l’identificativo pubblicitario (IDFA) né l’attribuzione pubblicitaria. Non combiniamo i tuoi dati dell’app con dati di terzi a fini pubblicitari, non condividiamo i tuoi dati con intermediari di dati e non vendiamo le tue informazioni personali.",
      ] },
      { heading: "Uso e condivisione dei dati dell’account", paragraphs: [
        "Usiamo i dati dell’account e della pratica sincronizzata per l’autenticazione, la sincronizzazione, la gestione dell’account e l’assistenza. I fornitori di servizi ci aiutano con autenticazione, email, hosting e archiviazione nei database. Apple o Google gestisce l’accesso quando scegli il relativo fornitore. Non usiamo i dati sulla respirazione per la pubblicità.",
      ] },
      { heading: "Funzionalità del dispositivo", paragraphs: [
        "L’audio e il feedback aptico sono riprodotti sul dispositivo. L’app non usa il microfono, la posizione precisa, i contatti o le foto. Su iOS puoi salvare le sessioni completate come minuti di mindfulness in Salute di Apple. Non leggiamo mai i dati di Salute. I promemoria giornalieri e le relative impostazioni degli esercizi restano sul dispositivo. Chiediamo il permesso solo quando attivi Salute o salvi un promemoria nelle impostazioni dell’app. Lì puoi disattivare ogni funzione.",
      ] },
      { heading: "Le tue scelte e la cancellazione dei dati", paragraphs: [
        "L’accesso è facoltativo. Per eliminare l’account, apri il menu dell’account e scegli «Elimina account». Conferma l’eliminazione tramite il link che ti inviamo via email. Dopo la conferma eliminiamo l’account e i dati di pratica sincronizzati. Elimina l’app per rimuovere i dati di pratica salvati sul dispositivo.",
      ] },
    ],
    website: { heading: "Siti web e link esterni", text: "Il sito web e le pagine esterne adottano proprie pratiche in materia di privacy. L’{link} spiega come il sito utilizza i dati.", label: "informativa sulla privacy del sito web" },
    contact: { heading: "Contatti", text: "Per domande sulla privacy, scrivi a {link}." },
  },
  "nl-NL": {
    title: "Privacybeleid voor Deep Breathing op iOS",
    updated: "Laatst bijgewerkt op 27 december 2026.",
    scope: "Dit beleid geldt voor de iOS-app Deep Breathing: Calm & Sleep vanaf versie 1.0.1.",
    sections: [
      { heading: "Oefenen zonder account", paragraphs: [
        "Je kunt de ademhalingsoefeningen zonder account doen. Je oefengeschiedenis, totalen en instellingen als gast blijven op je apparaat totdat je ervoor kiest om in te loggen.",
      ] },
      { heading: "Optioneel account en synchronisatie van oefeningen", paragraphs: [
        "Als je inlogt met Apple of Google, ontvangen we je account-ID, je e-mailadres en de naam als de aanbieder die deelt. We bewaren je oefengeschiedenis, totalen, opeenvolgende oefendagen en instellingen om je oefeningen te synchroniseren tussen je telefoon en de website.",
      ] },
      { heading: "Geen gebruiksanalyses of tracking", paragraphs: [
        "De iOS-app verzamelt geen gegevens voor gebruiksanalyses, maakt geen analyse-ID’s aan en stuurt geen analysegebeurtenissen naar Google Analytics. De app verwijdert analyse-ID’s en analysevoorkeuren die door een eerdere versie zijn opgeslagen.",
        "We volgen je niet in apps of op websites van andere bedrijven. De app vraagt geen toestemming voor tracking. We gebruiken geen advertentie-ID (IDFA) of advertentieattributie. We combineren je appgegevens niet met gegevens van derden voor advertenties, delen ze niet met gegevensmakelaars en verkopen je persoonsgegevens niet.",
      ] },
      { heading: "Hoe we accountgegevens gebruiken en delen", paragraphs: [
        "We gebruiken accountgegevens en gesynchroniseerde oefengegevens voor authenticatie, synchronisatie van oefeningen, accountbeheer en ondersteuning. Dienstverleners helpen ons met authenticatie, e-mail, hosting en gegevensopslag in databases. Als je Apple of Google kiest, regelt die aanbieder het inloggen. We gebruiken geen ademhalingsgegevens voor advertenties.",
      ] },
      { heading: "Apparaatfuncties", paragraphs: [
        "Geluid en trillingen worden op je apparaat afgespeeld. De app gebruikt geen microfoon, nauwkeurige locatie, contacten of foto’s. Op iOS kun je voltooide sessies als mindfulnessminuten bewaren in Apple Gezondheid. We lezen nooit gegevens uit Gezondheid. Dagelijkse herinneringen en de bijbehorende oefeninstellingen blijven op je apparaat. We vragen alleen toestemming wanneer je in de appinstellingen Gezondheid inschakelt of een herinnering bewaart. Daar kun je elke functie ook uitschakelen.",
      ] },
      { heading: "Je keuzes en het verwijderen van gegevens", paragraphs: [
        "Inloggen is optioneel. Om je account te verwijderen, open je het accountmenu en kies je ‘Account verwijderen’. Bevestig de verwijdering via de link die we je per e-mail sturen. Na bevestiging verwijderen we je account en de gesynchroniseerde oefengegevens. Verwijder de app om lokaal opgeslagen oefengegevens te wissen.",
      ] },
    ],
    website: { heading: "Websites en externe links", text: "De website en externe pagina’s hanteren hun eigen privacypraktijken. Het {link} beschrijft hoe de website gegevens gebruikt.", label: "privacybeleid van de website" },
    contact: { heading: "Contact", text: "Voor vragen over privacy kun je mailen naar {link}." },
  },
  "pl-PL": {
    title: "Polityka prywatności Deep Breathing na iOS",
    updated: "Ostatnia aktualizacja: 27 grudnia 2026 r.",
    scope: "Ta polityka dotyczy aplikacji Deep Breathing: Calm & Sleep na iOS od wersji 1.0.1.",
    sections: [
      { heading: "Ćwiczenia bez konta", paragraphs: [
        "Możesz wykonywać ćwiczenia oddechowe bez konta. Historia ćwiczeń w trybie gościa, podsumowania i ustawienia pozostają na Twoim urządzeniu, dopóki nie zdecydujesz się zalogować.",
      ] },
      { heading: "Opcjonalne konto i synchronizacja ćwiczeń", paragraphs: [
        "Jeśli zalogujesz się przez Apple lub Google, otrzymamy identyfikator konta, adres e-mail oraz dane imienne, jeśli dostawca je udostępni. Przechowujemy historię ćwiczeń, podsumowania, informacje o kolejnych dniach ćwiczeń i ustawienia, aby synchronizować Twoje ćwiczenia między telefonem a witryną.",
      ] },
      { heading: "Brak analityki użytkowania i śledzenia", paragraphs: [
        "Aplikacja na iOS nie zbiera danych analitycznych o użytkowaniu, nie tworzy identyfikatorów analitycznych ani nie wysyła zdarzeń do Google Analytics. Aplikacja usuwa identyfikatory analityczne i preferencje dotyczące analityki zapisane przez starszą wersję.",
        "Nie śledzimy Twojej aktywności w aplikacjach ani witrynach innych firm. Aplikacja nie prosi o zgodę na śledzenie. Nie korzystamy z identyfikatora reklamowego (IDFA) ani z atrybucji reklamowej. Nie łączymy Twoich danych z aplikacji z danymi stron trzecich do celów reklamowych, nie udostępniamy ich brokerom danych i nie sprzedajemy Twoich danych osobowych.",
      ] },
      { heading: "Jak wykorzystujemy i udostępniamy dane konta", paragraphs: [
        "Danych konta i zsynchronizowanych danych ćwiczeń używamy do uwierzytelniania, synchronizacji ćwiczeń, zarządzania kontem oraz udzielania pomocy. Dostawcy usług pomagają nam w uwierzytelnianiu, obsłudze poczty elektronicznej, hostingu i przechowywaniu danych w bazach. Jeśli wybierzesz Apple lub Google, wybrany dostawca obsłuży logowanie. Nie używamy danych dotyczących oddychania do celów reklamowych.",
      ] },
      { heading: "Funkcje urządzenia", paragraphs: [
        "Dźwięk i wibracje są odtwarzane na Twoim urządzeniu. Aplikacja nie używa mikrofonu, dokładnej lokalizacji, kontaktów ani zdjęć. W systemie iOS możesz zapisywać ukończone sesje jako minuty uważności w aplikacji Zdrowie. Nigdy nie odczytujemy danych z tej aplikacji. Codzienne przypomnienia i powiązane ustawienia ćwiczeń pozostają na urządzeniu. O zgodę prosimy tylko po włączeniu integracji z aplikacją Zdrowie lub zapisaniu przypomnienia w ustawieniach aplikacji. Tam też możesz wyłączyć każdą z tych funkcji.",
      ] },
      { heading: "Twoje wybory i usuwanie danych", paragraphs: [
        "Logowanie jest opcjonalne. Aby usunąć konto, otwórz menu konta i wybierz „Usuń konto”. Potwierdź usunięcie za pomocą linku, który wyślemy Ci e-mailem. Po potwierdzeniu usuniemy konto i zsynchronizowane dane ćwiczeń. Usuń aplikację, aby skasować dane ćwiczeń zapisane na urządzeniu.",
      ] },
    ],
    website: { heading: "Witryny i linki zewnętrzne", text: "Witryna i strony zewnętrzne stosują własne zasady dotyczące prywatności. {link} wyjaśnia, jak witryna wykorzystuje dane.", label: "Polityka prywatności witryny" },
    contact: { heading: "Kontakt", text: "Pytania dotyczące prywatności możesz przesłać na adres {link}." },
  },
  "sv-SE": {
    title: "Integritetspolicy för Deep Breathing på iOS",
    updated: "Senast uppdaterad den 27 december 2026.",
    scope: "Den här policyn gäller iOS-appen Deep Breathing: Calm & Sleep från och med version 1.0.1.",
    sections: [
      { heading: "Öva utan konto", paragraphs: [
        "Du kan göra andningsövningarna utan konto. Din övningshistorik, dina summerade värden och dina inställningar som gäst stannar på din enhet tills du väljer att logga in.",
      ] },
      { heading: "Frivilligt konto och synkning av övningar", paragraphs: [
        "Om du loggar in med Apple eller Google får vi ditt konto-ID, din e-postadress och ditt namn om leverantören delar det. Vi sparar din övningshistorik, summerade värden, dagar i följd då du har övat och inställningar för att synka dina övningar mellan telefonen och webbplatsen.",
      ] },
      { heading: "Ingen användningsanalys eller spårning", paragraphs: [
        "iOS-appen samlar inte in analysdata om användningen, skapar inga analysidentifierare och skickar inga analyshändelser till Google Analytics. Appen tar bort analysidentifierare och analysinställningar som tidigare versioner har sparat.",
        "Vi spårar dig inte i andra företags appar eller på deras webbplatser. Appen ber inte om tillstånd att spåra dig. Vi använder varken annonsidentifieraren (IDFA) eller annonsattribuering. Vi kombinerar inte dina appdata med uppgifter från tredje part i reklamsyfte, delar dem inte med datamäklare och säljer inte dina personuppgifter.",
      ] },
      { heading: "Hur vi använder och delar kontouppgifter", paragraphs: [
        "Vi använder kontouppgifter och synkade övningsdata för autentisering, synkning av övningar, kontohantering och support. Tjänsteleverantörer hjälper oss med autentisering, e-post, webbhotell och databaslagring. Apple eller Google hanterar inloggningen när du väljer den leverantören. Vi använder inte andningsdata för reklam.",
      ] },
      { heading: "Enhetens funktioner", paragraphs: [
        "Ljud och vibrationer spelas upp på din enhet. Appen använder inte mikrofonen, exakt platsinformation, kontakter eller bilder. På iOS kan du välja att spara avslutade pass som mindfulnessminuter i Apple Hälsa. Vi läser aldrig data från Hälsa. Dagliga påminnelser och tillhörande övningsinställningar stannar på enheten. Vi ber bara om tillstånd när du aktiverar Hälsa eller sparar en påminnelse i appens inställningar. Där kan du stänga av varje funktion för sig.",
      ] },
      { heading: "Dina val och radering av uppgifter", paragraphs: [
        "Du väljer själv om du vill logga in. Öppna kontomenyn och välj ”Radera konto” för att ta bort ditt konto. Bekräfta raderingen via länken som vi skickar med e-post. Efter bekräftelsen raderar vi kontot och synkade övningsdata. Ta bort appen för att radera övningsdata som sparats på enheten.",
      ] },
    ],
    website: { heading: "Webbplatser och externa länkar", text: "Webbplatsen och externa sidor har egna integritetsrutiner. I {link} hittar du information om hur webbplatsen använder uppgifter.", label: "webbplatsens integritetspolicy" },
    contact: { heading: "Kontakt", text: "Om du har frågor om integritet kan du mejla {link}." },
  },
};

const supportEmail = "support@deepbreathingexercises.com";

export function getIosPrivacyMetadata(locale: LocaleCode): Metadata {
  const { title, scope } = policy[locale];
  return {
    title: { absolute: title },
    description: scope,
    alternates: null,
    openGraph: null,
    twitter: null,
    robots: { index: false, follow: false },
  };
}

function linkedParagraph(text: string, href: string, label: string) {
  const [before, after] = text.split("{link}");
  return h("p", null, before, h("a", { href, className: "underline underline-offset-4" }, label), after);
}

export function IosPrivacyPolicy({ locale }: { locale: LocaleCode }) {
  const { title, updated, scope, sections, website, contact } = policy[locale];
  const headingClass = "text-xl font-semibold text-foreground sm:text-2xl";
  return h("main", { className: "min-h-screen bg-background text-foreground" },
    h("article", { className: "mx-auto max-w-3xl space-y-8 px-4 py-12 leading-relaxed sm:px-6 sm:py-16" },
      h("header", { className: "space-y-3" },
        h("h1", { className: "text-3xl font-semibold tracking-tight sm:text-4xl" }, title),
        h("p", { className: "text-sm text-muted-foreground" }, updated),
        h("p", null, scope),
      ),
      ...sections.map(({ heading, paragraphs }) => h("section", { key: heading, className: "space-y-3" },
        h("h2", { className: headingClass }, heading),
        ...paragraphs.map((paragraph) => h("p", { key: paragraph }, paragraph)),
      )),
      h("section", { className: "space-y-3" },
        h("h2", { className: headingClass }, website.heading),
        linkedParagraph(website.text, localizePathname("/privacy", locale), website.label),
      ),
      h("section", { className: "space-y-3 break-words" },
        h("h2", { className: headingClass }, contact.heading),
        linkedParagraph(contact.text, `mailto:${supportEmail}`, supportEmail),
      ),
    ),
  );
}

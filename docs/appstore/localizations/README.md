# App Store Connect localizations

Build 18 drafts for free v1, with no in-app purchases. The [English baseline](../listing-FINAL.md) defines the advertised feature set. Review the copy against the [health claims audit](../health-claims-audit.md) and wait for owner sign-off on the [physical-device gate](../submission-checklist.md#build-18-physical-device-gate-required-before-screenshots-or-asc-entry) before entering these drafts in App Store Connect.

Edit [listings.json](listings.json) and run `node docs/appstore/localizations/validate.mjs --write-readme` from the repository root to regenerate this reference. Run the same command without the flag to validate the JSON and check that this reference is current.

The English fields are copied verbatim, including existing search term overlap. The nine localized drafts use distinct name, subtitle, and keyword terms. The keyword field must fit both the 100-character limit and the 100-byte UTF-8 limit in [Apple’s platform version reference](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/).

The Spanish copy can be reused for `es-MX` after a regional wording review. It uses the same `/es` web routes. Use `nl-NL` for Dutch readers in the Netherlands and Belgium.

## Copyright

```text
© 2026 Amorim Abiassi Ferreira
```

## English baseline (`en-US`)

### Name

```text
Deep Breathing: Calm & Sleep
```

### Subtitle

```text
Box, 4-7-8 & Calm Breathing
```

### Promotional text

```text
Free guided breathing for calm, focus, and sleep. Try box breathing, 4-7-8, coherent breathing, and the physiological sigh, with soothing audio and gentle haptics.
```

### Keywords

```text
breathing,calm,box breathing,4-7-8,sleep,anxiety,meditation,relax,stress,breathe,focus,mindfulness
```

### Description

```text
Deep Breathing Exercises guides you through established breathing patterns with a smooth, animated orb visualizer. Open the app and follow a session; no sign-up or account is required for the core experience.

BREATHING MODES

• Box Breathing (4-4-4-4) — equal inhale, hold, exhale, hold. A commonly practiced rhythm for a focused breathing break; individual experiences vary.
• 4-7-8 Breathing — extended-exhale pattern often used in a wind-down routine; it is not a sleep treatment.
• Coherent Breathing (5.5-5.5) — slow, even rhythm at roughly 5 breaths per minute. The app makes no heart-rate or other health-outcome promise.
• Physiological Sigh — double inhale followed by a long exhale. A brief guided pattern for stressful moments; effects vary by person.

Plus more guided patterns inside the app: Ujjayi, Belly Breathing, and Pursed-Lip Breathing.

FEATURES

• Animated orb visualizer — a gentle, pulsing cue that expands and contracts with each phase of your breath.
• Audio soundscapes — drone tones, binaural beats, and pink noise to deepen focus. Phase cue tones mark each breath transition.
• Haptic feedback — subtle vibrations guide your breath, so you can breathe eyes-closed.
• Session timer — choose a 1, 3, 5, or 10 minute session.
• Adjustable speed — slow down or speed up any pattern to match your capacity.
• Local session stats — sessions and minutes tracked on-device, no account required.
• Keep-awake mode — screen stays on during your session.
• Dark and light mode support.

BREATHING AND YOUR HEALTH

Deep Breathing Exercises provides timed breathing guidance based on established patterns. It is not a medical device and does not diagnose, treat, or prevent any condition. Breathing practices are not a substitute for professional care, and individual results are not guaranteed. Consult a qualified healthcare provider before starting a new practice, especially if you have a respiratory condition, cardiovascular issue, or are pregnant.

PRIVACY

The iOS app does not collect usage analytics or track you across other companies’ apps and websites. The app works without an account. Optional Apple or Google sign-in syncs practice sessions and settings. See our iOS Privacy Policy at deepbreathingexercises.com/ios-privacy.html.
```

### Support URL

```text
https://deepbreathingexercises.com/support
```

### Marketing URL

```text
https://deepbreathingexercises.com
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

## Japanese (`ja`)

### Name

```text
深呼吸エクササイズ
```

### Subtitle

```text
ボックス呼吸・4-7-8・タイマー
```

### Promotional text

```text
ひと息つきたいときに、音とやさしい振動に合わせて深呼吸。ボックス呼吸や4-7-8呼吸法などを無料で練習できます。
```

### Keywords

```text
腹式呼吸,マインドフルネス,リラックス,ウジャイ,瞑想法,寝る前
```

### Description

```text
画面の円がふくらんだら息を吸い、小さくなったら吐きます。アプリを開いたら、好きな呼吸法を選んですぐに始められます。基本機能はアカウント登録なしで使えます。

呼吸モード

• ボックス呼吸（4-4-4-4）：吸う、止める、吐く、止めるの4段階を同じ長さで行います。
• 4-7-8呼吸法：息を長めに吐く呼吸法です。寝る前のひとときにも取り入れられます。
• コヒーレント呼吸（5.5秒ずつ）：1分間に約5回、一定のペースでゆっくり呼吸します。
• 生理的ため息：2回続けて息を吸い、その後ゆっくり長く吐きます。

ウジャイ呼吸、腹式呼吸、口すぼめ呼吸もガイド付きで練習できます。

機能

• 呼吸の段階に合わせて、画面の円が大きくなったり小さくなったりします。
• ドローン音、バイノーラルビート、ピンクノイズを選べます。息を吸うタイミングや吐くタイミングを音で知らせます。
• やさしい振動を合図に、目を閉じたままでも練習できます。
• タイマーは1分、3分、5分、10分から選べます。
• どの呼吸法も、自分に合うペースに調整できます。
• セッションの回数と合計時間を端末に記録します。アカウントは不要です。
• セッション中は画面をオンのままにできます。
• ライトモードとダークモードに対応しています。

呼吸と健康

このアプリは、一般的に行われている呼吸法をタイマーでガイドします。医療機器ではなく、病気の診断、治療、予防を目的とするものではありません。呼吸の練習は専門家による医療の代わりにはなりません。効果には個人差があり、結果を保証するものではありません。新しい呼吸法を始める前に、医師などの医療従事者に相談してください。呼吸器や心臓・血管に疾患がある方、妊娠中の方は特に注意が必要です。

プライバシー

このiOSアプリは利用状況の分析データを収集せず、他社のアプリやウェブサイトをまたいで利用者を追跡しません。アカウントなしで利用できます。AppleまたはGoogleでのログインは任意です。ログインすると、セッションの記録と設定が同期されます。iOSのプライバシーポリシーは deepbreathingexercises.com/ios-privacy.html でご確認ください。
```

### Support URL

```text
https://deepbreathingexercises.com/ja/support
```

### Marketing URL

```text
https://deepbreathingexercises.com/ja
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

## German (`de-DE`)

### Name

```text
Atemübungen: Tief durchatmen
```

### Subtitle

```text
Box-Atmung, 4-7-8, Timer
```

### Promotional text

```text
Kostenlose Atemübungen mit Klängen und sanften Vibrationen. Probiere Box-Atmung, die 4-7-8-Atemtechnik, kohärentes Atmen und den physiologischen Seufzer.
```

### Keywords

```text
Atemtechnik,Atempause,Atemtraining,Meditation,Entspannung,Achtsamkeit,Bauchatmung,Ujjayi
```

### Description

```text
Öffne die App, wähle eine Atemübung und folge dem Rhythmus der Kugel auf dem Bildschirm. Für die Grundfunktionen brauchst du kein Konto.

ATEMÜBUNGEN

• Box-Atmung (4-4-4-4): Atme ein, halte die Luft an, atme aus und mach eine Pause. Alle vier Phasen sind gleich lang.
• 4-7-8-Atemtechnik: Eine Übung mit langer Ausatmung, die du zum Beispiel in deine Abendroutine einbauen kannst.
• Kohärentes Atmen (je 5,5 Sekunden): Atme langsam und gleichmäßig, ungefähr fünf Atemzüge pro Minute.
• Physiologischer Seufzer: Atme zweimal hintereinander ein und anschließend lange aus.

Weitere geführte Übungen sind Ujjayi-Atmung, Bauchatmung und Atmen mit der Lippenbremse.

FUNKTIONEN

• Eine animierte Kugel wird im Atemrhythmus größer und kleiner.
• Wähle zwischen lang gehaltenen Tönen, binauralen Beats und rosa Rauschen. Signaltöne markieren den Wechsel der Atemphase.
• Sanfte Vibrationen geben den Takt vor, auch wenn du die Augen schließt.
• Wähle eine Dauer von 1, 3, 5 oder 10 Minuten.
• Passe das Tempo jeder Übung an deinen eigenen Rhythmus an.
• Die App speichert die Anzahl und Dauer deiner Übungen auf dem Gerät. Dafür brauchst du kein Konto.
• Der Bildschirm kann während der Übung eingeschaltet bleiben.
• Die App unterstützt den hellen und dunklen Modus.

ATMEN UND GESUNDHEIT

Die App leitet dich mit einem Timer durch etablierte Atemübungen. Sie ist kein Medizinprodukt und dient weder der Diagnose noch der Behandlung oder Vorbeugung von Erkrankungen. Atemübungen ersetzen keine professionelle medizinische Betreuung. Individuelle Ergebnisse sind nicht garantiert. Lass dich vor Beginn einer neuen Atemübung von einer qualifizierten medizinischen Fachkraft beraten. Das gilt besonders bei Atemwegs- oder Herz-Kreislauf-Erkrankungen und in der Schwangerschaft.

DATENSCHUTZ

Die iOS-App erhebt keine Daten zur Nutzungsanalyse und verfolgt dich nicht über Apps oder Websites anderer Unternehmen hinweg. Du kannst die App ohne Konto nutzen. Wenn du dich freiwillig mit Apple oder Google anmeldest, synchronisiert die App deine Übungsdaten und Einstellungen. Die iOS-Datenschutzerklärung findest du unter deepbreathingexercises.com/ios-privacy.html.
```

### Support URL

```text
https://deepbreathingexercises.com/de/support
```

### Marketing URL

```text
https://deepbreathingexercises.com/de
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

## French (`fr-FR`)

### Name

```text
Respiration carrée et 4-7-8
```

### Subtitle

```text
Cohérence cardiaque, minuteur
```

### Promotional text

```text
Des exercices gratuits avec des sons et de légères vibrations. Essayez la respiration carrée, la méthode 4-7-8, la cohérence cardiaque et le soupir physiologique.
```

### Keywords

```text
profonde,exercices,soupir,physiologique,relaxation,méditation,pleine conscience,abdominale,ujjayi
```

### Description

```text
Choisissez un exercice et suivez à l’écran le mouvement de la sphère pour savoir quand inspirer et expirer. Les fonctions principales sont accessibles sans compte.

EXERCICES DE RESPIRATION

• Respiration carrée (4-4-4-4) : inspirez, retenez votre souffle, expirez, puis faites une pause. Les quatre phases ont la même durée.
• Respiration 4-7-8 : un exercice à expiration prolongée que vous pouvez intégrer à votre routine du soir.
• Cohérence cardiaque (5,5 secondes par phase) : respirez lentement et à un rythme régulier, à raison d’environ cinq cycles par minute.
• Soupir physiologique : inspirez deux fois de suite, puis expirez longuement.

Vous pouvez aussi pratiquer la respiration Ujjayi, la respiration diaphragmatique et la respiration à lèvres pincées.

FONCTIONNALITÉS

• Une sphère animée grossit et rétrécit au rythme de votre respiration.
• Choisissez des sons continus, des battements binauraux ou du bruit rose. Des signaux sonores marquent les changements de phase.
• De légères vibrations vous guident même les yeux fermés.
• Réglez la durée de votre séance sur 1, 3, 5 ou 10 minutes.
• Ajustez la vitesse de chaque exercice à votre rythme.
• Le nombre de séances et les minutes de pratique sont enregistrés sur votre appareil, sans compte.
• Vous pouvez garder l’écran allumé pendant la séance.
• L’app prend en charge les modes clair et sombre.

RESPIRATION ET SANTÉ

L’app vous guide dans des exercices de respiration courants à l’aide d’un minuteur. Ce n’est pas un dispositif médical. Elle ne sert ni à diagnostiquer, ni à traiter, ni à prévenir une maladie. Les exercices respiratoires ne remplacent pas les soins d’un professionnel et les résultats individuels ne sont pas garantis. Consultez un professionnel de santé qualifié avant de commencer une nouvelle pratique, en particulier si vous souffrez de troubles respiratoires ou cardiovasculaires, ou si vous êtes enceinte.

CONFIDENTIALITÉ

L’app iOS ne recueille pas de statistiques d’utilisation et ne suit pas votre activité sur les apps et sites d’autres entreprises. Vous pouvez l’utiliser sans compte. La connexion facultative avec Apple ou Google permet de synchroniser vos séances et vos réglages. La politique de confidentialité iOS est disponible sur deepbreathingexercises.com/ios-privacy.html.
```

### Support URL

```text
https://deepbreathingexercises.com/fr/support
```

### Marketing URL

```text
https://deepbreathingexercises.com/fr
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

## Spanish (Spain) (`es-ES`)

### Name

```text
Respiración cuadrada y 4-7-8
```

### Subtitle

```text
Ejercicios con temporizador
```

### Promotional text

```text
Practica gratis con sonidos y vibraciones suaves. Prueba la respiración cuadrada, la técnica 4-7-8, la respiración coherente y el suspiro fisiológico.
```

### Keywords

```text
profunda,coherente,suspiro,fisiológico,relajación,meditación,atención plena,diafragmática
```

### Description

```text
Sigue el movimiento de una esfera animada para practicar distintos ejercicios de respiración. Abre la app y empieza una sesión. Las funciones principales están disponibles sin crear una cuenta.

MODOS DE RESPIRACIÓN

• Respiración cuadrada (4-4-4-4): inspira, aguanta la respiración, espira y haz una pausa. Las cuatro fases duran lo mismo.
• Respiración 4-7-8: una técnica con espiración prolongada que puedes incorporar a tu rutina antes de acostarte.
• Respiración coherente (5,5 segundos por fase): respira despacio y a un ritmo constante, unas cinco veces por minuto.
• Suspiro fisiológico: inspira dos veces seguidas y después suelta el aire poco a poco.

También puedes practicar la respiración Ujjayi, la respiración diafragmática y la respiración con labios fruncidos.

FUNCIONES

• Una esfera animada se expande y se contrae al ritmo de la respiración.
• Elige entre tonos continuos, pulsos binaurales o ruido rosa. Las señales sonoras marcan los cambios de fase.
• Las vibraciones suaves te guían incluso con los ojos cerrados.
• Elige una sesión de 1, 3, 5 o 10 minutos.
• Ajusta la velocidad de cada ejercicio a tu propio ritmo.
• El número de sesiones y los minutos de práctica se guardan en el dispositivo, sin necesidad de una cuenta.
• Puedes mantener la pantalla encendida durante la sesión.
• La app es compatible con los modos claro y oscuro.

RESPIRACIÓN Y SALUD

La app marca el ritmo de cada fase de los ejercicios de respiración. No es un dispositivo médico y no diagnostica, trata ni previene ninguna enfermedad. La práctica respiratoria no sustituye la atención profesional y no se garantizan resultados individuales. Consulta a un profesional sanitario cualificado antes de iniciar una nueva práctica, especialmente si tienes una afección respiratoria o cardiovascular o si estás embarazada.

PRIVACIDAD

La app para iOS no recopila datos de análisis de uso ni sigue tu actividad en apps y sitios web de otras empresas. Puedes usarla sin cuenta. Si decides iniciar sesión con Apple o Google, se sincronizan tus sesiones y ajustes. Consulta la política de privacidad de la app para iOS en deepbreathingexercises.com/ios-privacy.html.
```

### Support URL

```text
https://deepbreathingexercises.com/es/support
```

### Marketing URL

```text
https://deepbreathingexercises.com/es
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

## Portuguese (Brazil) (`pt-BR`)

### Name

```text
Respiração quadrada e 4-7-8
```

### Subtitle

```text
Exercícios com temporizador
```

### Promotional text

```text
Pratique de graça com sons e vibrações suaves. Experimente a respiração quadrada, a técnica 4-7-8, a respiração coerente e o suspiro fisiológico.
```

### Keywords

```text
profunda,coerente,suspiro,fisiológico,relaxamento,meditação,atenção plena,diafragmática,ujjayi
```

### Description

```text
Acompanhe o movimento de uma esfera animada para praticar diferentes exercícios de respiração. Abra o app e inicie uma sessão. Os recursos principais funcionam sem cadastro.

MODOS DE RESPIRAÇÃO

• Respiração quadrada (4-4-4-4): inspire, segure a respiração, expire e faça uma pausa. As quatro fases têm a mesma duração.
• Respiração 4-7-8: uma técnica de expiração prolongada que você pode incluir na sua rotina antes de dormir.
• Respiração coerente (5,5 segundos por fase): respire devagar e em ritmo constante, cerca de cinco vezes por minuto.
• Suspiro fisiológico: inspire duas vezes seguidas e depois solte o ar em uma expiração longa.

Você também pode praticar a respiração Ujjayi, a respiração diafragmática e a respiração com lábios semicerrados.

RECURSOS

• Uma esfera animada se expande e se contrai no ritmo da respiração.
• Escolha entre tons contínuos, batidas binaurais ou ruído rosa. Sinais sonoros indicam as mudanças de fase.
• Vibrações suaves guiam a prática mesmo de olhos fechados.
• Escolha uma sessão de 1, 3, 5 ou 10 minutos.
• Ajuste a velocidade de cada exercício ao seu ritmo.
• O total de sessões e os minutos de prática ficam salvos no dispositivo, sem precisar de conta.
• Você pode manter a tela ligada durante a sessão.
• O app oferece modos claro e escuro.

RESPIRAÇÃO E SAÚDE

O app marca o tempo de cada etapa de técnicas de respiração conhecidas. Não é um dispositivo médico e não diagnostica, trata nem previne doenças. Exercícios respiratórios não substituem o atendimento profissional, e resultados individuais não são garantidos. Consulte um profissional de saúde qualificado antes de iniciar uma nova prática, especialmente se você tem uma condição respiratória ou cardiovascular ou se está grávida.

PRIVACIDADE

O app para iOS não coleta dados de análise de uso nem rastreia você em apps e sites de outras empresas. Você pode usá-lo sem conta. O login com Apple ou Google é opcional. Se você entrar, o app sincroniza suas sessões e configurações. Consulte a política de privacidade do app para iOS em deepbreathingexercises.com/ios-privacy.html.
```

### Support URL

```text
https://deepbreathingexercises.com/pt/support
```

### Marketing URL

```text
https://deepbreathingexercises.com/pt
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

## Italian (`it`)

### Name

```text
Respirazione profonda
```

### Subtitle

```text
Box breathing, 4-7-8 e timer
```

### Promotional text

```text
Esercizi gratuiti di respirazione quadrata, diaframmatica e 4-7-8. Segui il ritmo con i suoni e le leggere vibrazioni dell’app.
```

### Keywords

```text
esercizi,quadrata,coerente,sospiro,fisiologico,rilassamento,meditazione,diaframmatica,ujjayi,respiro
```

### Description

```text
Segui il movimento di una sfera animata per praticare diversi esercizi di respirazione. Apri l’app e avvia una sessione. Le funzioni principali sono disponibili senza registrazione.

TECNICHE DI RESPIRAZIONE

• Respirazione quadrata (4-4-4-4): inspira, trattieni il respiro, espira e fai una pausa. Le quattro fasi hanno la stessa durata.
• Respirazione 4-7-8: una tecnica con espirazione prolungata, da provare anche nella routine serale.
• Respirazione coerente (5,5 secondi per fase): respira lentamente a un ritmo regolare, circa cinque volte al minuto.
• Sospiro fisiologico: inspira due volte di seguito, poi espira a lungo.

Puoi provare anche la respirazione Ujjayi, la respirazione diaframmatica e la respirazione a labbra socchiuse.

FUNZIONI

• Una sfera animata si espande e si contrae al ritmo del respiro.
• Scegli tra suoni continui, battimenti binaurali e rumore rosa. I segnali acustici indicano i cambi di fase.
• Vibrazioni leggere ti guidano anche a occhi chiusi.
• Scegli una sessione da 1, 3, 5 o 10 minuti.
• Regola la velocità di ogni esercizio secondo il tuo ritmo.
• Il numero di sessioni e i minuti di pratica vengono salvati sul dispositivo, senza bisogno di un account.
• Puoi tenere lo schermo acceso durante la sessione.
• L’app supporta la modalità chiara e quella scura.

RESPIRAZIONE E SALUTE

L’app usa un timer per guidarti in esercizi di respirazione consolidati. Non è un dispositivo medico e non serve a diagnosticare, trattare o prevenire alcuna patologia. Gli esercizi di respirazione non sostituiscono le cure di un professionista e i risultati individuali non sono garantiti. Consulta un professionista sanitario qualificato prima di iniziare una nuova pratica, soprattutto se hai disturbi respiratori o cardiovascolari o se sei in gravidanza.

PRIVACY

L’app per iOS non raccoglie dati di analisi sull’utilizzo e non tiene traccia della tua attività nelle app e sui siti di altre aziende. Puoi usarla senza un account. Con l’accesso facoltativo tramite Apple o Google puoi sincronizzare le sessioni e le impostazioni. Leggi l’informativa sulla privacy per iOS su deepbreathingexercises.com/ios-privacy.html.
```

### Support URL

```text
https://deepbreathingexercises.com/it/support
```

### Marketing URL

```text
https://deepbreathingexercises.com/it
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

## Dutch (Netherlands and Belgium) (`nl-NL`)

### Name

```text
Ademhalingsoefeningen
```

### Subtitle

```text
Box breathing, 4-7-8 en timer
```

### Promotional text

```text
Volg de ademhalingsoefeningen met geluid en zachte trillingen. Oefen gratis met box breathing, buikademhaling of de 4-7-8-techniek.
```

### Keywords

```text
coherente,ademhaling,fysiologische,zucht,buikademhaling,ontspanning,meditatie,mindfulness,ujjayi
```

### Description

```text
Kies een ademhalingsoefening en volg de bol op het scherm. Zo zie je wanneer je in- en uitademt. Voor de basisfuncties heb je geen account nodig.

ADEMHALINGSTECHNIEKEN

• Box breathing (4-4-4-4): adem in, houd je adem in, adem uit en pauzeer. Alle vier de fases duren even lang.
• 4-7-8-ademhaling: een oefening met een lange uitademing die je ook in je avondroutine kunt opnemen.
• Coherente ademhaling (5,5 seconden per fase): adem langzaam en gelijkmatig, ongeveer vijf keer per minuut.
• Fysiologische zucht: adem twee keer achter elkaar in en adem daarna lang uit.

Je kunt ook oefenen met ujjayi-ademhaling, buikademhaling en ademen met getuite lippen.

FUNCTIES

• Een geanimeerde bol wordt groter en kleiner op het ritme van je ademhaling.
• Kies uit aanhoudende tonen, binaural beats en roze ruis. Een signaaltoon geeft aan wanneer de volgende fase begint.
• Lichte trillingen begeleiden je ook als je je ogen sluit.
• Kies een sessie van 1, 3, 5 of 10 minuten.
• Kies voor elke oefening een tempo dat bij je past.
• De app bewaart het aantal sessies en minuten op je apparaat. Je hebt hiervoor geen account nodig.
• Je kunt het scherm tijdens de sessie aanlaten.
• De app ondersteunt de lichte en donkere modus.

ADEMHALING EN GEZONDHEID

De app gebruikt een timer om je te begeleiden bij gangbare ademhalingsoefeningen. De app is geen medisch hulpmiddel en is niet bedoeld om aandoeningen vast te stellen, te behandelen of te voorkomen. Ademhalingsoefeningen vervangen geen professionele zorg. Individuele resultaten zijn niet gegarandeerd. Raadpleeg een gekwalificeerde zorgverlener voordat je aan een nieuwe oefening begint, vooral als je een luchtweg- of hart- en vaataandoening hebt of zwanger bent.

PRIVACY

De iOS-app verzamelt geen gegevens voor gebruiksanalyse en volgt je niet in apps of op websites van andere bedrijven. Je kunt de app zonder account gebruiken. Als je inlogt met Apple of Google, synchroniseert de app je sessies en instellingen. Lees het iOS-privacybeleid op deepbreathingexercises.com/ios-privacy.html.
```

### Support URL

```text
https://deepbreathingexercises.com/nl/support
```

### Marketing URL

```text
https://deepbreathingexercises.com/nl
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

## Polish (`pl`)

### Name

```text
Ćwiczenia oddechowe
```

### Subtitle

```text
Oddychanie pudełkowe i 4-7-8
```

### Promotional text

```text
Wypróbuj oddychanie pudełkowe, technikę 4-7-8 i oddychanie przeponowe. Ćwiczenia są bezpłatne, a dźwięki i delikatne wibracje wyznaczają rytm oddechu.
```

### Keywords

```text
minutnik,oddech,przeponowy,koherentne,westchnienie,relaks,medytacja,uważność,ujjayi,kwadratowy
```

### Description

```text
Wybierz ćwiczenie i obserwuj kulę na ekranie. Jej ruch podpowiada, kiedy wziąć wdech, a kiedy zrobić wydech. Podstawowe funkcje działają bez zakładania konta.

TECHNIKI ODDECHOWE

• Oddychanie pudełkowe (4-4-4-4): wdech, wstrzymanie oddechu, wydech i pauza. Każda faza trwa tyle samo.
• Oddychanie 4-7-8: technika z wydłużonym wydechem, którą możesz włączyć do wieczornej rutyny.
• Oddychanie koherentne (wdech i wydech po 5,5 sekundy): oddychaj powoli i równomiernie, około pięciu oddechów na minutę.
• Westchnienie fizjologiczne: zrób dwa wdechy z rzędu, a następnie długi wydech.

Możesz też ćwiczyć oddech Ujjayi, oddychanie przeponowe i wydech przez lekko przymknięte usta.

FUNKCJE

• Animowana kula powiększa się i zmniejsza w rytmie oddechu.
• Wybierz dźwięki o stałym brzmieniu, dudnienia binauralne lub szum różowy. Sygnały dźwiękowe oznaczają zmianę fazy.
• Delikatne wibracje wyznaczają rytm nawet przy zamkniętych oczach.
• Ustaw czas sesji na 1, 3, 5 lub 10 minut.
• Dostosuj tempo każdego ćwiczenia do swoich możliwości.
• Aplikacja zapisuje liczbę sesji i łączny czas ćwiczeń w minutach na urządzeniu, bez konieczności logowania.
• Podczas sesji ekran może pozostać włączony.
• Aplikacja obsługuje tryb jasny i ciemny.

ODDYCHANIE A ZDROWIE

Aplikacja odmierza czas podczas wykonywania znanych ćwiczeń oddechowych. Nie jest wyrobem medycznym i nie służy do diagnozowania, leczenia ani zapobiegania chorobom. Ćwiczenia oddechowe nie zastępują profesjonalnej opieki, a indywidualne wyniki nie są gwarantowane. Przed rozpoczęciem nowych ćwiczeń skonsultuj się z wykwalifikowanym pracownikiem ochrony zdrowia, zwłaszcza jeśli masz chorobę układu oddechowego lub krążenia albo jesteś w ciąży.

PRYWATNOŚĆ

Aplikacja na iOS nie zbiera danych do analizy użytkowania ani nie śledzi Twojej aktywności w aplikacjach i witrynach innych firm. Możesz ćwiczyć bez konta. Opcjonalne logowanie przez Apple lub Google umożliwia synchronizację sesji i ustawień. Polityka prywatności aplikacji na iOS jest dostępna na stronie deepbreathingexercises.com/ios-privacy.html.
```

### Support URL

```text
https://deepbreathingexercises.com/pl/support
```

### Marketing URL

```text
https://deepbreathingexercises.com/pl
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

## Swedish (`sv`)

### Name

```text
Andningsövningar
```

### Subtitle

```text
Boxandning, 4-7-8 och timer
```

### Promotional text

```text
Öva gratis med ljud och lätta vibrationer. Prova fyrkantsandning, 4-7-8-andning, koherent andning och fysiologisk suck.
```

### Keywords

```text
fyrkantsandning,koherent,andning,fysiologisk,suck,magandning,avslappning,meditation,mindfulness
```

### Description

```text
Välj en andningsövning och följ klotet på skärmen. Rörelsen visar när du ska andas in och ut. Du behöver inget konto för att använda grundfunktionerna.

ANDNINGSTEKNIKER

• Boxandning (fyrkantsandning, 4-4-4-4): andas in, håll andan, andas ut och pausa. Alla fyra steg är lika långa.
• 4-7-8-andning: en övning med lång utandning som du kan lägga in i kvällsrutinen.
• Koherent andning (5,5 sekunder per fas): andas långsamt och jämnt, ungefär fem andetag per minut.
• Fysiologisk suck: andas in två gånger i följd och andas sedan ut länge.

Du kan även öva på ujjayi-andning, magandning och utandning med lätt slutna läppar.

FUNKTIONER

• Ett animerat klot växer och krymper i takt med andningen.
• Välj mellan långa, jämna toner, binaurala toner och rosa brus. Ljudsignaler markerar fasbytena.
• Lätta vibrationer guidar dig även när du blundar.
• Välj en övning på 1, 3, 5 eller 10 minuter.
• Anpassa tempot för varje övning efter vad som passar dig.
• Antalet pass och minuter sparas på enheten. Inget konto behövs.
• Du kan låta skärmen vara tänd under övningen.
• Appen har stöd för ljust och mörkt läge.

ANDNING OCH HÄLSA

Appen använder en timer för att guida dig genom etablerade andningsövningar. Den är ingen medicinteknisk produkt och är inte avsedd att diagnostisera, behandla eller förebygga sjukdom. Andningsövningar ersätter inte professionell vård. Individuella resultat kan inte garanteras. Rådgör med kvalificerad vårdpersonal innan du börjar med en ny övning, särskilt om du har en luftvägssjukdom eller hjärt-kärlsjukdom eller om du är gravid.

INTEGRITET

iOS-appen samlar inte in användningsstatistik och spårar dig inte i andra företags appar eller på deras webbplatser. Du kan använda appen utan konto. Om du väljer att logga in med Apple eller Google synkroniseras dina övningspass och inställningar. Läs integritetspolicyn för iOS på deepbreathingexercises.com/ios-privacy.html.
```

### Support URL

```text
https://deepbreathingexercises.com/sv/support
```

### Marketing URL

```text
https://deepbreathingexercises.com/sv
```

### Privacy policy URL

```text
https://deepbreathingexercises.com/ios-privacy.html
```

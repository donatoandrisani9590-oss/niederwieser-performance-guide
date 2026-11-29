// Texte der Oberfläche (Deutsch). Ein Wort je Sache, siehe Glossar in docs/konzept/NEXT-APP-PLAN.md.
// Italienisch und Englisch folgen in Etappe 1 als gleich aufgebaute Dateien.
export const de = {
  app: { name: 'Performance Manager', company: 'Niederwieser', testData: 'Testdaten', skip: 'Zum Inhalt springen' },
  nav: {
    label: 'Hauptnavigation', start: 'Start', me: 'Mein Bereich', team: 'Mein Team', hr: 'HR', salary: 'Gehaltsrunde', knowledge: 'Wissen',
    here: 'Du bist hier', open: 'Menü öffnen', close: 'Menü schließen', signOut: 'Abmelden', signedIn: 'Angemeldet',
    roles: { hr: 'HR', manager: 'Führungskraft', employee: 'Mitarbeiter' },
  },
  login: {
    title: 'Anmelden', lead: 'Mit deiner Firmen-Adresse.', email: 'E-Mail-Adresse', password: 'Passwort', submit: 'Anmelden',
    forgot: 'Passwort vergessen?', forgotSent: (mail: string) => `Wir haben dir einen Link an ${mail} geschickt. Damit legst du ein neues Passwort fest.`,
    forgotNeedMail: 'Trag zuerst deine E-Mail-Adresse ein.',
    heroTitle: 'Klarheit über Ziele, Leistung und Entwicklung.',
    heroText: 'Zielvereinbarung, Selbstreflexion und Beurteilung an einem Ort. Die App führt dich Schritt für Schritt.',
    linkHint: 'Du hast einen persönlichen Link für deine Selbstreflexion bekommen? Dann brauchst du kein Konto: Öffne einfach den Link.',
    errors: {
      invalid: 'E-Mail-Adresse oder Passwort stimmt nicht. Prüfe beides und versuch es noch einmal.',
      domain: 'Bitte melde dich mit deiner Firmen-Adresse an (@niederwiesergroup.com).',
      disabled: 'Dieses Konto ist gesperrt. Wende dich an HR.',
      tooMany: 'Zu viele Versuche. Warte ein paar Minuten und versuch es dann erneut.',
      network: 'Keine Verbindung. Prüfe dein Netz und versuch es noch einmal.',
      unknown: 'Die Anmeldung hat nicht geklappt. Versuch es bitte noch einmal.',
    },
  },
  start: {
    hello: (name: string) => `Hallo ${name}`, lead: 'Das steht für dich an.',
    nowTitle: 'Jetzt dran', nowEmpty: 'Im Moment ist nichts zu tun.',
    nowEmptyHint: 'Deine Aufgaben erscheinen hier, sobald dieser Bereich in der neuen App fertig ist. Bis dahin arbeitest du wie gewohnt in der bisherigen App.',
    cycleTitle: 'Der Ablauf im Jahr', cycleNow: 'Wir sind hier',
    areasTitle: 'Bereiche',
  },
  cycle: {
    steps: [
      { key: 'goals', title: 'Zielvereinbarung', when: 'Januar bis Februar', text: 'Führungskraft und Mitarbeiter vereinbaren die Ziele für das Jahr.' },
      { key: 'mid', title: 'Zwischenstand', when: 'Juni bis Juli', text: 'Kurzer Blick: Wo stehen die Ziele, was braucht es noch?' },
      { key: 'self', title: 'Selbstreflexion', when: 'November', text: 'Der Mitarbeiter schätzt sich selbst ein.' },
      { key: 'review', title: 'Beurteilung und Gespräch', when: 'November bis Januar', text: 'Die Führungskraft beurteilt, beide sprechen darüber.' },
      { key: 'share', title: 'Freigabe', when: 'nach dem Gespräch', text: 'Der Mitarbeiter sieht seine Beurteilung und bestätigt sie.' },
    ],
  },
  soon: {
    title: 'Dieser Bereich zieht gerade um', stage: (n: number) => `Geplant für Etappe ${n}`,
    hint: 'Bis dahin findest du alles wie gewohnt in der bisherigen App. Deine Daten sind dieselben.',
  },
  areas: {
    me: { title: 'Mein Bereich', text: 'Deine Ziele, deine Selbstreflexion und deine Beurteilung, Jahr für Jahr.' },
    team: { title: 'Mein Team', text: 'Wer ist wie weit? Der nächste Schritt je Person.' },
    hr: { title: 'HR', text: 'Stand je Führungskraft, Konten, Versionen und Sicherung.' },
    salary: { title: 'Gehaltsrunde', text: 'Gehälter und Erhöhungen auf Basis der Beurteilungen.' },
    knowledge: { title: 'Wissen', text: 'So entsteht dein GPS, die fünf Stufen und der Ablauf im Jahr.' },
  },
  knowledge: {
    title: 'Wissen', lead: 'Kurz erklärt, was hinter den Zahlen steht.',
    gps: { title: 'So entsteht dein GPS', text: 'Probier es aus: Zielerreichung und Kompetenzen verändern, das Ergebnis rechnet mit.' },
    levels: { title: 'Die fünf Stufen', text: 'Was Stufe 1 bis 5 bedeuten, mit Beispielen.' },
    competencies: { title: 'Kompetenzen', text: 'Jede Kompetenz mit ihren fünf Verhaltensankern.' },
    cycle: { title: 'Der Ablauf im Jahr', text: 'Wer macht wann was?' },
  },
  gps: {
    title: 'So entsteht dein GPS',
    lead: 'Der GPS (Global Performance Score) fasst ein Jahr in einer Zahl von 1 bis 5 zusammen: zur Hälfte aus den Zielen, zur Hälfte aus den Kompetenzen.',
    step1: '1. Ziele (WAS)', step1Text: 'Jede Zielerreichung in Prozent wird zu einer Stufe. Die Gewichtung bestimmt, wie stark ein Ziel zählt.',
    step2: '2. Kompetenzen (WIE)', step2Text: 'Fünf Kompetenzen, jede mit einer Stufe von 1 bis 5. Alle zählen gleich.',
    step3: '3. Ergebnis', leader: 'Mit Führungsverantwortung',
    leaderHint: 'Dann zählen die Führungskompetenzen mit: Ziele 50 %, Kernkompetenzen 25 %, Führungskompetenzen 25 %.',
    goal: (n: number) => `Ziel ${n}`, weight: 'Gewichtung', achievement: 'Zielerreichung', level: 'Stufe', contribution: 'Beitrag',
    core: 'Kernkompetenzen', lead2: 'Führungskompetenzen', avg: 'Mittelwert',
    coreNames: ['Fachkompetenz & Anwendung', 'Kommunikation & Zusammenarbeit', 'Problemlösekompetenz', 'Anpassungsfähigkeit', 'Selbstorganisation'],
    leadNames: ['Mitarbeiterführung & -entwicklung', 'Strategisches Denken', 'Entscheidungsfähigkeit', 'Execution & Performance Mgmt', 'Stakeholder-Mgmt & Konflikte'],
    sumHint: (sum: number) => `Die Gewichtungen ergeben ${sum} %. Für die echte Zielvereinbarung müssen es 100 % sein; hier rechnet das Beispiel anteilig.`,
    formula: 'Rechnung', was: 'WAS (Ziele)', wie: 'WIE (Kompetenzen)', wieLead: 'WIE (Führung)',
    table: 'Von der Zielerreichung zur Stufe',
    ranges: ['unter 70 %', '70 bis unter 90 %', '90 bis unter 111 %', '111 bis unter 131 %', 'ab 131 %'],
    levelNames: ['Nicht erreicht', 'Teilweise erreicht', 'Erreicht', 'Übertroffen', 'Herausragend'],
    yourLevel: 'Dein Beispiel',
  },
  common: { loading: 'Lädt …', back: 'Zurück', open: 'Öffnen', oldApp: 'Zur bisherigen App' },
}

export type Texts = typeof de

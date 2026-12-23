import { ES, FR, PT, SV, JA, KO, ZH } from "./landing-v2-locales";

export type LandingLang = "de" | "en" | "es" | "fr" | "pt" | "sv" | "ja" | "ko" | "zh";

export const LANDING_LANGUAGES: { code: LandingLang; label: string; short: string }[] = [
  { code: "de", label: "Deutsch", short: "DE" },
  { code: "en", label: "English", short: "EN" },
  { code: "es", label: "Español", short: "ES" },
  { code: "fr", label: "Français", short: "FR" },
  { code: "pt", label: "Português", short: "PT" },
  { code: "sv", label: "Svenska", short: "SV" },
  { code: "ja", label: "日本語", short: "JA" },
  { code: "ko", label: "한국어", short: "KO" },
  { code: "zh", label: "中文", short: "ZH" },
];

export interface ShowcaseSkin {
  id: string;
  accent: string;
  accentSoft: string;
  border: string;
  points: number;
  stars: number;
  games: number;
}

/** 8 curated real standard skins from MIXED_SKIN_ORDER with distinct worlds & accents */
export const SHOWCASE_SKINS: ShowcaseSkin[] = [
  { id: "fox-girl", accent: "#ff7b1c", accentSoft: "rgba(255, 123, 28, 0.22)", border: "rgba(255, 165, 80, 0.65)", points: 340, stars: 16, games: 4 },
  { id: "turbo-trail", accent: "#f97316", accentSoft: "rgba(249, 115, 22, 0.22)", border: "rgba(251, 146, 60, 0.68)", points: 360, stars: 19, games: 5 },
  { id: "neon-droid", accent: "#22d3ee", accentSoft: "rgba(34, 211, 238, 0.22)", border: "rgba(34, 211, 238, 0.68)", points: 290, stars: 14, games: 4 },
  { id: "princess-tiara", accent: "#f472b6", accentSoft: "rgba(244, 114, 182, 0.22)", border: "rgba(244, 114, 182, 0.65)", points: 380, stars: 18, games: 5 },
  { id: "t-rex", accent: "#34d399", accentSoft: "rgba(52, 211, 153, 0.22)", border: "rgba(52, 211, 153, 0.68)", points: 510, stars: 28, games: 7 },
  { id: "bright-mind", accent: "#38bdf8", accentSoft: "rgba(56, 189, 248, 0.22)", border: "rgba(56, 189, 248, 0.68)", points: 420, stars: 22, games: 6 },
  { id: "magical-girl", accent: "#a855f7", accentSoft: "rgba(168, 85, 247, 0.22)", border: "rgba(192, 132, 252, 0.68)", points: 460, stars: 24, games: 6 },
  { id: "raccoon-girl", accent: "#f59e0b", accentSoft: "rgba(245, 158, 11, 0.22)", border: "rgba(251, 191, 36, 0.68)", points: 310, stars: 15, games: 4 },
];

const LANDING_V2_BG_IDS = new Set([
  "fox-girl",
  "bright-mind",
  "neon-droid",
  "princess-tiara",
  "t-rex",
  "turbo-trail",
  "magical-girl",
  "raccoon-girl",
  "galaxy-scout",
]);

/** Dedicated lightweight WebP backgrounds exclusively for /landing-v2 (~24-84 KB vs 1.2-1.8 MB originals). */
export function getLandingV2BackgroundUrl(skinId: string): string {
  if (LANDING_V2_BG_IDS.has(skinId)) {
    return `/images/landing-v2-bg/${skinId}.webp`;
  }
  return `/skins/backgrounds/${skinId}.png`;
}

export interface LandingV2Copy {
  nav: {
    features: string;
    howItWorks: string;
    adventure: string;
    pricing: string;
    login: string;
    startFree: string;
  };
  hero: {
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  howItWorks: {
    cards: { title: string; desc: string }[];
  };
  adventureHero: {
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    body: string;
  };
  integratedRewards: {
    title: string;
    titleAccent: string;
    subtitle: string;
    cards: { title: string; desc: string }[];
    counter: string;
  };
  skinPreview: {
    title: string;
    subtitle: string;
    chooseHero: string;
    demoNote: string;
  };
  legacy: {
    title: string;
    titleAccent: string;
    subtitle: string;
    perHero: string;
    allTwelve: string;
  };
  minigames: {
    title: string;
    subtitle: string;
    starsBadge: string;
  };
  boards: {
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    parentTitle: string;
    parentItems: string[];
    kidTitle: string;
    kidItems: string[];
    desktopLabel: string;
    desktopDesc: string;
  };
  moreFeatures: {
    title: string;
    titleAccent: string;
    subtitle: string;
    items: { title: string; desc: string }[];
  };
  faq: {
    title: string;
    items: { q: string; a: string }[];
  };
  finalCta: {
    title: string;
    subtitle: string;
    button: string;
    webAccess: string;
  };
  phone: {
    kidGreeting: string;
    parentGreeting: string;
    stars: string;
    games: string;
    points: string;
    tasks: string;
    tasksOpen: string;
    newTask: string;
    rewards: string;
    rewardsReady: string;
    newReward: string;
    treasure: string;
    treasureSub: string;
    approvals: string;
    approvalsSub: string;
    sendPoints: string;
    familyGoals: string;
    pinboard: string;
    leaderboard: string;
    bonus: string;
  };
}

const DE: LandingV2Copy = {
  nav: {
    features: "Funktionen",
    howItWorks: "So funktioniert’s",
    adventure: "Die Abenteuerwelt",
    pricing: "Preise",
    login: "Anmelden",
    startFree: "Kostenlos starten",
  },
  hero: {
    titleLine1: "Weniger erinnern.",
    titleLine2: "Mehr Motivation.",
    subtitle: "Aufgaben, Routinen und Belohnungen für euren Familienalltag.",
    ctaPrimary: "Kostenlos starten",
    ctaSecondary: "App entdecken",
  },
  howItWorks: {
    cards: [
      {
        title: "Aufgaben erledigen",
        desc: "Gemeinsam passende Aufgaben und Routinen für eure Familie festlegen.",
      },
      {
        title: "Punkte sammeln",
        desc: "Für erledigte Aufgaben gibt’s Punkte – fair, motivierend und individuell.",
      },
      {
        title: "Belohnungen freischalten",
        desc: "Punkte gegen gemeinsame Erlebnisse, Extras oder individuelle Wünsche eintauschen.",
      },
    ],
  },
  adventureHero: {
    titleLine1: "Kleine Aufgaben.",
    titleLine2: "Große Abenteuer.",
    subtitle: "Auch ohne eigene Belohnungen gibt es jede Menge zu entdecken.",
    body: "Kinder sammeln Punkte, entdecken neue Welten, schalten Helden frei und erleben ihre eigenen Fortschritte.",
  },
  integratedRewards: {
    title: "Punkte sammeln. Neue Welten entdecken.",
    titleAccent: "Neue Welten entdecken.",
    subtitle: "Über 120 Helden und Welten zum Freischalten.",
    cards: [
      { title: "Magische Welten", desc: "Original-Hintergründe aus fantasievollen Little-Champs-Themenwelten." },
      { title: "Neue Helden", desc: "Eine bunte Auswahl einzigartiger Original-Avatare zum Freischalten." },
      { title: "Individuelle Designs", desc: "Jeder Skin verwandelt das Kinder-Dashboard in eine eigene kleine Welt." },
    ],
    counter: "Mit jeder erledigten Aufgabe rückt das nächste Abenteuer ein Stück näher.",
  },
  skinPreview: {
    title: "Klicke auf einen Helden und erlebe, wie sich deine App sofort verwandelt.",
    subtitle: "",
    chooseHero: "Wähle einen Helden:",
    demoNote: "Interaktive Vorschau mit Original-Skins – direkt ohne Anmeldung ausprobieren.",
  },
  legacy: {
    title: "12 legendäre Helden.", titleAccent: "legendäre Helden.",
    subtitle: "Entdecke die 48 Sterne und schalte Schritt für Schritt die Little Champs Legacy frei.",
    perHero: "4 Sterne = 1 Legacy-Held",
    allTwelve: "12 × 4 Sterne = 48 Sterne",
  },
  minigames: {
    title: "Spielen, lernen und Neues entdecken.",
    subtitle: "Freischaltbare Lern- und Minispiele sorgen für zusätzliche Motivation.",
    starsBadge: "Ab {{count}} ★",
  },
  boards: {
    titleLine1: "Für Kinder ein Abenteuer.",
    titleLine2: "Für Eltern eine Erleichterung.",
    subtitle: "Auf Smartphone, Tablet und am Desktop – jeder sieht genau das, was im Alltag hilft.",
    parentTitle: "Elternboard",
    parentItems: [
      "Aufgaben erstellen und verwalten",
      "Fortschritte verfolgen",
      "Aufgaben bestätigen",
      "Belohnungen erstellen",
      "Routinen organisieren",
      "Familienziele verwalten",
    ],
    kidTitle: "Kinderboard",
    kidItems: [
      "Aufgaben erledigen",
      "Punkte sammeln",
      "Belohnungen freischalten",
      "Helden und Welten entdecken",
      "Minispiele spielen",
      "Eigene Fortschritte sehen",
    ],
    desktopLabel: "Auch großartig als Desktop-Web-App",
    desktopDesc: "Aufgaben, Pinnwand, Familienziele und Bestenliste übersichtlich nebeneinander auf iPad & Computer.",
  },
  moreFeatures: {
    title: "Flexibel & elternnah.", titleAccent: "elternnah.",
    subtitle: "Von Routinen und Belohnungen bis zu Kalender, Chat und Kindersicherheit – alles an einem Ort und flexibel anpassbar.",
    items: [
      { title: "Aufgaben & Routinen", desc: "Individuelle Aufgaben, flexible Wiederholungen, Mehrfachaufgaben wie 3× Zähneputzen, Fälligkeiten und optionale Fotobeweise – einzeln, für mehrere Mitglieder oder gemeinsam im Team." },
      { title: "Kindersicher & geschützt", desc: "Geschlossener, werbefreier Familienraum ohne eigene Kinder-E-Mail – per Profilwechsel oder Device-Link-Code, mit PIN-Schutz für Elternprofile, voller Einsicht im Familienchat und ohne Käufe durch Kinder." },
      { title: "Individuelle Belohnungen", desc: "Eigene Belohnungen erstellen, Punktepreise festlegen, Wünsche äußern, Belohnungen teilen und eingelöste Gutscheine in der Schatztruhe sammeln." },
      { title: "Familienziele & Abstimmungen", desc: "Zusammen Punkte sammeln, gemeinsame Erlebnisse freischalten und per Familienabstimmung gemeinsam entscheiden." },
      { title: "Familienkalender", desc: "Gemeinsame Termine organisieren und Google Kalender verbinden." },
      { title: "Familienzentrale", desc: "Familienchat, Pinnwand und gemeinsame Einkaufsliste – verfügbar in 9 Sprachen sowie im Light- und Dark-Mode." },
      { title: "Fortschritte & Erfolge", desc: "Bestenlisten, Bonusziele, Eltern-Statistiken und persönliche Fortschritte übersichtlich verfolgen." },
      { title: "Volle Kontrolle für Eltern", desc: "Aufgaben bestätigen, Push-Benachrichtigungen erhalten, Punkte vergeben und Funktionen je nach Alter steuern – etwa Minispiele, den ruhigen Fokus-Modus oder die Bestenliste einfach ein- und ausschalten." },
    ],
  },
  faq: {
    title: "Häufig gestellte Fragen",
    items: [
      {
        q: "Brauchen Kinder ein eigenes Smartphone oder eine E-Mail-Adresse?",
        a: "Nein! Kinder können entweder über euer Gerät im Profilwechsel mitmachen oder ein eigenes Tablet/Handy per einfachem Familien-Code verknüpfen – ganz ohne eigene E-Mail-Adresse.",
      },
      {
        q: "Funktioniert Little Champs auch, wenn ich keine eigenen Belohnungen erstelle?",
        a: "Ja! Über 120 freischaltbare Avatare, Skins und Hintergründe, 48 versteckte Sterne für die 12 Legacy-Helden sowie 12 Lern- und Minispiele sorgen schon von Haus aus für langfristige Motivation.",
      },
      {
        q: "Auf welchen Geräten läuft Little Champs?",
        a: "Little Champs funktioniert im Browser auf jedem Computer, Tablet und Smartphone sowie als native App für iPhone und iPad (LG TV App folgt in Kürze).",
      },
      {
        q: "Ist der Einstieg wirklich kostenlos?",
        a: "Ja, der Free-Tarif ist dauerhaft kostenlos für bis zu 3 Familienmitglieder – inklusive Aufgaben, Punkten, Belohnungen, Skins und Push-Benachrichtigungen.",
      },
    ],
  },
  finalCta: {
    title: "Bereit für euer Abenteuer?",
    subtitle: "Macht euren Familienalltag gemeinsam ein bisschen einfacher und ein ganzes Stück spannender.",
    button: "Kostenlos starten",
    webAccess: "Direkt im Browser starten",
  },
  phone: {
    kidGreeting: "Hallo Mila!",
    parentGreeting: "Hallo Mama!",
    stars: "Sterne",
    games: "Spiele",
    points: "Punkte",
    tasks: "Aufgaben",
    tasksOpen: "3 offen heute",
    newTask: "+ Aufgabe",
    rewards: "Belohnungen",
    rewardsReady: "2 einlösbar!",
    newReward: "+ Belohnung",
    treasure: "Schatztruhe",
    treasureSub: "1 Gutschein bereit",
    approvals: "Genehmigungen",
    approvalsSub: "2 warten auf dich",
    sendPoints: "Punkte senden",
    familyGoals: "Familienziele",
    pinboard: "Pinnwand",
    leaderboard: "Bestenliste",
    bonus: "Bonus",
  },
};

const EN: LandingV2Copy = {
  nav: {
    features: "Features",
    howItWorks: "How it works",
    adventure: "Adventure World",
    pricing: "Pricing",
    login: "Sign in",
    startFree: "Start for free",
  },
  hero: {
    titleLine1: "Less Reminding.",
    titleLine2: "More Motivation.",
    subtitle: "Tasks, routines, and rewards designed for everyday family life.",
    ctaPrimary: "Start for free",
    ctaSecondary: "Explore the app",
  },
  howItWorks: {
    cards: [
      { title: "Complete tasks", desc: "Set up age-appropriate chores and daily routines together as a family." },
      { title: "Collect points", desc: "Every completed task earns points – fair, encouraging, and customizable." },
      { title: "Unlock rewards", desc: "Redeem points for family experiences, treats, or personal wishes." },
    ],
  },
  adventureHero: {
    titleLine1: "Small Tasks.",
    titleLine2: "Big Adventures.",
    subtitle: "Even without custom rewards, there is plenty to discover.",
    body: "Kids earn points, explore new worlds, unlock heroes, and celebrate their own progress.",
  },
  integratedRewards: {
    title: "Earn points. Discover new worlds.",
    titleAccent: "Discover new worlds.",
    subtitle: "Over 120 heroes and worlds to unlock.",
    cards: [
      { title: "Magical Worlds", desc: "Original illustrated backdrops from imaginative Little Champs worlds." },
      { title: "New Heroes", desc: "A colorful collection of original character avatars ready to unlock." },
      { title: "Personal Themes", desc: "Every skin transforms the Kid Dashboard into its own unique world." },
    ],
    counter: "With every completed task, the next adventure gets a little closer.",
  },
  skinPreview: {
    title: "Click a hero and watch your app transform instantly.",
    subtitle: "",
    chooseHero: "Pick a hero:",
    demoNote: "Interactive preview using original app skins – try it right here without signing in.",
  },
  legacy: {
    title: "12 Legendary Heroes.", titleAccent: "Legendary Heroes.",
    subtitle: "Discover all 48 hidden stars and unlock the Little Champs Legacy step by step.",
    perHero: "4 Stars = 1 Legacy Hero",
    allTwelve: "12 × 4 Stars = 48 Stars",
  },
  minigames: {
    title: "Play, learn, and discover more.",
    subtitle: "Unlockable learning and minigames bring extra motivation along the way.",
    starsBadge: "At {{count}} ★",
  },
  boards: {
    titleLine1: "An adventure for kids.",
    titleLine2: "A relief for parents.",
    subtitle: "On phone, tablet, and desktop – everyone sees exactly what helps most.",
    parentTitle: "Parent Board",
    parentItems: [
      "Create and manage tasks",
      "Track daily progress",
      "Approve completed chores",
      "Create custom rewards",
      "Organize family routines",
      "Manage shared family goals",
    ],
    kidTitle: "Kid Board",
    kidItems: [
      "Complete daily tasks",
      "Collect points",
      "Unlock rewards",
      "Discover heroes and worlds",
      "Play learning minigames",
      "Watch personal progress grow",
    ],
    desktopLabel: "Also shines as a Desktop Web App",
    desktopDesc: "Tasks, pinboard, family goals, and leaderboard neatly side by side on iPad & desktop.",
  },
  moreFeatures: {
    title: "Flexible & Parent-Friendly.", titleAccent: "Parent-Friendly.",
    subtitle: "From routines and rewards to calendar, chat, and kid safety – everything in one place and flexibly customizable.",
    items: [
      { title: "Tasks & Routines", desc: "Custom chores, flexible schedules, multi-step tasks like brushing teeth 3× a day, due dates, and optional photo proof – individually, for multiple members, or together as a team." },
      { title: "Kid-Safe & Protected", desc: "A closed, ad-free family space with no child email needed – join via profile switching or Device Link code, with PIN-protected parent profiles, full chat visibility for parents, and no purchases by kids." },
      { title: "Custom Rewards", desc: "Create your own rewards, set point prices, add wish-list ideas, share rewards, and keep redeemed vouchers in the treasure chest." },
      { title: "Family Goals & Polls", desc: "Pool points together, unlock shared experiences, and decide together with family polls." },
      { title: "Family Calendar", desc: "Organize family appointments and connect Google Calendar." },
      { title: "Family Hub", desc: "Family chat, pinboard, and shared shopping list – available in 9 languages with Light and Dark Mode." },
      { title: "Progress & Achievements", desc: "Track leaderboards, bonus goals, parent statistics, and personal progress at a glance." },
      { title: "Full Control for Parents", desc: "Approve tasks, receive push notifications, award points, and tailor features by age – simply turn minigames, calm Focus Mode, or the leaderboard on or off." },
    ],
  },
  faq: {
    title: "Frequently Asked Questions",
    items: [
      {
        q: "Do kids need their own phone or email address?",
        a: "No! Kids can either switch profiles on a parent's device or link a tablet/phone with a simple family code – no email address required.",
      },
      {
        q: "Does Little Champs work even if I don't create custom rewards?",
        a: "Yes! Over 120 unlockable avatars, skins, and worlds, 48 hidden stars for the 12 Legacy Heroes, and 12 learning minigames keep kids motivated right out of the box.",
      },
      {
        q: "Which devices does Little Champs support?",
        a: "Little Champs runs in the browser on any computer, tablet, or smartphone, plus native iPhone and iPad apps (LG TV app coming soon).",
      },
      {
        q: "Is it really free to start?",
        a: "Yes! The Free plan is free forever for up to 3 family members – including tasks, points, rewards, skins, and push notifications.",
      },
    ],
  },
  finalCta: {
    title: "Ready for your adventure?",
    subtitle: "Make everyday family life a little easier and a whole lot more exciting together.",
    button: "Start for free",
    webAccess: "Open directly in browser",
  },
  phone: {
    kidGreeting: "Hi Mila!",
    parentGreeting: "Hi Mom!",
    stars: "Stars",
    games: "Games",
    points: "Points",
    tasks: "Tasks",
    tasksOpen: "3 open today",
    newTask: "+ Task",
    rewards: "Rewards",
    rewardsReady: "2 ready!",
    newReward: "+ Reward",
    treasure: "Treasure Chest",
    treasureSub: "1 reward ready",
    approvals: "Approvals",
    approvalsSub: "2 waiting for you",
    sendPoints: "Send Points",
    familyGoals: "Family Goals",
    pinboard: "Pinboard",
    leaderboard: "Leaderboard",
    bonus: "Bonus",
  },
};

const COPY_MAP: Record<LandingLang, LandingV2Copy> = {
  de: DE,
  en: EN,
  es: ES,
  fr: FR,
  pt: PT,
  sv: SV,
  ja: JA,
  ko: KO,
  zh: ZH,
};

export function getLandingV2Copy(language: string | undefined): LandingV2Copy {
  const code = (language || "de").toLowerCase().slice(0, 2) as LandingLang;
  return COPY_MAP[code] ?? EN;
}

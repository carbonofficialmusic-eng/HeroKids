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
  { id: "bright-mind", accent: "#38bdf8", accentSoft: "rgba(56, 189, 248, 0.22)", border: "rgba(56, 189, 248, 0.68)", points: 420, stars: 22, games: 6 },
  { id: "neon-droid", accent: "#22d3ee", accentSoft: "rgba(34, 211, 238, 0.22)", border: "rgba(34, 211, 238, 0.68)", points: 290, stars: 14, games: 4 },
  { id: "princess-tiara", accent: "#f472b6", accentSoft: "rgba(244, 114, 182, 0.22)", border: "rgba(244, 114, 182, 0.65)", points: 380, stars: 18, games: 5 },
  { id: "t-rex", accent: "#34d399", accentSoft: "rgba(52, 211, 153, 0.22)", border: "rgba(52, 211, 153, 0.68)", points: 510, stars: 28, games: 7 },
  { id: "turbo-trail", accent: "#f97316", accentSoft: "rgba(249, 115, 22, 0.22)", border: "rgba(251, 146, 60, 0.68)", points: 360, stars: 19, games: 5 },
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
    subtitle: "Über 120 Helden und Welten zum Freischalten.",
    cards: [
      { title: "Magische Welten", desc: "Original-Hintergründe aus fantasievollen Little-Champs-Themenwelten." },
      { title: "Neue Helden", desc: "Eine bunte Auswahl einzigartiger Original-Avatare zum Freischalten." },
      { title: "Individuelle Designs", desc: "Jeder Skin verwandelt das Kinder-Dashboard in eine eigene kleine Welt." },
    ],
    counter: "Mit jeder erledigten Aufgabe rückt das nächste Abenteuer ein Stück näher.",
  },
  skinPreview: {
    title: "Dein Held. Deine Welt. Dein Abenteuer.",
    subtitle: "Klicke auf einen Helden und erlebe, wie sich deine App sofort verwandelt.",
    chooseHero: "Wähle einen Helden:",
    demoNote: "Interaktive Vorschau mit Original-Skins – direkt ohne Anmeldung ausprobieren.",
  },
  legacy: {
    title: "12 legendäre Helden.",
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
    title: "Flexibel & elternnah.",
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
    subtitle: "Over 120 heroes and worlds to unlock.",
    cards: [
      { title: "Magical Worlds", desc: "Original illustrated backdrops from imaginative Little Champs worlds." },
      { title: "New Heroes", desc: "A colorful collection of original character avatars ready to unlock." },
      { title: "Personal Themes", desc: "Every skin transforms the Kid Dashboard into its own unique world." },
    ],
    counter: "With every completed task, the next adventure gets a little closer.",
  },
  skinPreview: {
    title: "Your Hero. Your World. Your Adventure.",
    subtitle: "Click a hero and watch your app transform instantly.",
    chooseHero: "Pick a hero:",
    demoNote: "Interactive preview using original app skins – try it right here without signing in.",
  },
  legacy: {
    title: "12 Legendary Heroes.",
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
    title: "Flexible & Parent-Friendly.",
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

const ES: LandingV2Copy = {
  ...EN,
  nav: { features: "Funciones", howItWorks: "Cómo funciona", adventure: "Mundo de aventuras", pricing: "Precios", login: "Iniciar sesión", startFree: "Empezar gratis" },
  hero: { titleLine1: "Menos recordatorios.", titleLine2: "Más motivación.", subtitle: "Tareas, rutinas y recompensas para el día a día en familia.", ctaPrimary: "Empezar gratis", ctaSecondary: "Descubrir la app" },
  howItWorks: {
    cards: [
      { title: "Completar tareas", desc: "Definid juntos tareas y rutinas adaptadas a vuestra familia." },
      { title: "Sumar puntos", desc: "Cada tarea completada otorga puntos de forma justa y motivadora." },
      { title: "Desbloquear recompensas", desc: "Canjead puntos por planes en familia, extras o deseos personales." },
    ],
  },
  adventureHero: { titleLine1: "Pequeñas tareas.", titleLine2: "Grandes aventuras.", subtitle: "Incluso sin recompensas propias, hay muchísimo por descubrir.", body: "Los niños acumulan puntos, descubren nuevos mundos, desbloquean héroes y ven su propio progreso." },
  integratedRewards: {
    title: "Sumar puntos. Descubrir nuevos mundos.",
    subtitle: "Más de 120 héroes y mundos por desbloquear.",
    cards: [
      { title: "Mundos mágicos", desc: "Fondos originales de los fantásticos universos de Little Champs." },
      { title: "Nuevos héroes", desc: "Una selección variada de avatares originales para desbloquear." },
      { title: "Diseños propios", desc: "Cada skin transforma el panel infantil en un mundo único." },
    ],
    counter: "Con cada tarea completada, la próxima aventura está un poco más cerca.",
  },
  skinPreview: { title: "Tu héroe. Tu mundo. Tu aventura.", subtitle: "Haz clic en un héroe y mira cómo se transforma tu app al instante.", chooseHero: "Elige un héroe:", demoNote: "Vista previa interactiva con skins originales, sin necesidad de registro." },
  legacy: { title: "12 héroes legendarios.", subtitle: "Descubre las 48 estrellas y desbloquea paso a paso Little Champs Legacy.", perHero: "4 estrellas = 1 héroe Legacy", allTwelve: "12 × 4 estrellas = 48 estrellas" },
  minigames: { title: "Jugar, aprender y descubrir.", subtitle: "Minijuegos educativos desbloqueables que aportan motivación extra.", starsBadge: "Desde {{count}} ★" },
  boards: { ...EN.boards, titleLine1: "Una aventura para los niños.", titleLine2: "Un alivio para los padres.", parentTitle: "Panel de padres", kidTitle: "Panel infantil" },
  finalCta: { title: "¿Listos para vuestra aventura?", subtitle: "Haced que el día a día en familia sea más sencillo y mucho más emocionante.", button: "Empezar gratis", webAccess: "Abrir en el navegador" },
};

const FR: LandingV2Copy = {
  ...EN,
  nav: { features: "Fonctions", howItWorks: "Comment ça marche", adventure: "Monde d’aventure", pricing: "Tarifs", login: "Connexion", startFree: "Commencer gratuitement" },
  hero: { titleLine1: "Moins de rappels.", titleLine2: "Plus de motivation.", subtitle: "Tâches, routines et récompenses pensées pour le quotidien en famille.", ctaPrimary: "Commencer gratuitement", ctaSecondary: "Découvrir l’app" },
  howItWorks: {
    cards: [
      { title: "Réaliser les tâches", desc: "Définissez ensemble des tâches et routines adaptées à votre famille." },
      { title: "Gagner des points", desc: "Chaque tâche accomplie rapporte des points – juste et motivant." },
      { title: "Débloquer des récompenses", desc: "Échangez les points contre des sorties, extras ou envies personnelles." },
    ],
  },
  adventureHero: { titleLine1: "Petites tâches.", titleLine2: "Grandes aventures.", subtitle: "Même sans récompenses personnalisées, il y a tant à découvrir.", body: "Les enfants gagnent des points, explorent de nouveaux mondes, débloquent des héros et suivent leurs progrès." },
  integratedRewards: {
    title: "Gagner des points. Découvrir de nouveaux mondes.",
    subtitle: "Plus de 120 héros et mondes à débloquer.",
    cards: [
      { title: "Mondes magiques", desc: "Décors originaux issus des univers féeriques de Little Champs." },
      { title: "Nouveaux héros", desc: "Une collection colorée d’avatars originaux à débloquer." },
      { title: "Designs uniques", desc: "Chaque skin transforme le tableau enfant en un univers personnel." },
    ],
    counter: "À chaque tâche accomplie, la prochaine aventure se rapproche un peu plus.",
  },
  skinPreview: { title: "Ton héros. Ton monde. Ton aventure.", subtitle: "Clique sur un héros et découvre comment ton app se transforme aussitôt.", chooseHero: "Choisis un héros :", demoNote: "Aperçu interactif avec les skins originaux – sans inscription." },
  legacy: { title: "12 héros légendaires.", subtitle: "Découvrez les 48 étoiles et débloquez Little Champs Legacy étape par étape.", perHero: "4 étoiles = 1 héros Legacy", allTwelve: "12 × 4 étoiles = 48 étoiles" },
  minigames: { title: "Jouer, apprendre et découvrir.", subtitle: "Des mini-jeux éducatifs à débloquer pour encore plus de motivation.", starsBadge: "Dès {{count}} ★" },
  boards: { ...EN.boards, titleLine1: "Une aventure pour les enfants.", titleLine2: "Un vrai soulagement pour les parents.", parentTitle: "Tableau parents", kidTitle: "Tableau enfants" },
  finalCta: { title: "Prêts pour l’aventure ?", subtitle: "Rendez votre quotidien familial plus simple et beaucoup plus passionnant.", button: "Commencer gratuitement", webAccess: "Ouvrir dans le navigateur" },
};

const PT: LandingV2Copy = {
  ...EN,
  nav: { features: "Recursos", howItWorks: "Como funciona", adventure: "Mundo de Aventuras", pricing: "Preços", login: "Entrar", startFree: "Começar grátis" },
  hero: { titleLine1: "Menos cobranças.", titleLine2: "Mais motivação.", subtitle: "Tarefas, rotinas e recompensas para o dia a dia da sua família.", ctaPrimary: "Começar grátis", ctaSecondary: "Conhecer o app" },
  adventureHero: { titleLine1: "Pequenas tarefas.", titleLine2: "Grandes aventuras.", subtitle: "Mesmo sem recompensas próprias, há muito o que descobrir.", body: "As crianças ganham pontos, exploram novos mundos, desbloqueiam heróis e acompanham o próprio progresso." },
  integratedRewards: { ...EN.integratedRewards, title: "Ganhar pontos. Descobrir novos mundos.", subtitle: "Mais de 120 heróis e mundos para desbloquear.", counter: "A cada tarefa concluída, a próxima aventura fica um pouco mais perto." },
  skinPreview: { ...EN.skinPreview, title: "Seu herói. Seu mundo. Sua aventura.", chooseHero: "Escolha um herói:" },
  legacy: { ...EN.legacy, title: "12 heróis lendários." },
  minigames: { ...EN.minigames, title: "Jogar, aprender e descobrir." },
  boards: { ...EN.boards, titleLine1: "Uma aventura para as crianças.", titleLine2: "Um alívio para os pais.", parentTitle: "Painel dos pais", kidTitle: "Painel das crianças" },
  finalCta: { title: "Prontos para a aventura?", subtitle: "Deixem a rotina familiar mais leve e muito mais divertida juntos.", button: "Começar grátis", webAccess: "Abrir no navegador" },
};

const SV: LandingV2Copy = {
  ...EN,
  nav: { features: "Funktioner", howItWorks: "Så fungerar det", adventure: "Äventyrsvärlden", pricing: "Priser", login: "Logga in", startFree: "Börja gratis" },
  hero: { titleLine1: "Mindre tjat.", titleLine2: "Mer motivation.", subtitle: "Uppgifter, rutiner och belöningar för familjens vardag.", ctaPrimary: "Börja gratis", ctaSecondary: "Upptäck appen" },
  adventureHero: { titleLine1: "Små uppgifter.", titleLine2: "Stora äventyr.", subtitle: "Även utan egna belöningar finns massor att upptäcka.", body: "Barn samlar poäng, utforskar nya världar, låser upp hjältar och ser sina egna framsteg." },
  integratedRewards: { ...EN.integratedRewards, title: "Samla poäng. Upptäck nya världar.", subtitle: "Över 120 hjältar och världar att låsa upp.", counter: "För varje slutförd uppgift kommer nästa äventyr lite närmare." },
  skinPreview: { ...EN.skinPreview, title: "Din hjälte. Din värld. Ditt äventyr.", chooseHero: "Välj en hjälte:" },
  legacy: { ...EN.legacy, title: "12 legendariska hjältar." },
  minigames: { ...EN.minigames, title: "Spela, lär och upptäck nytt." },
  boards: { ...EN.boards, titleLine1: "Ett äventyr för barnen.", titleLine2: "En lättnad för föräldrarna.", parentTitle: "Föräldrapanel", kidTitle: "Barnpanel" },
  finalCta: { title: "Redo för ert äventyr?", subtitle: "Gör familjens vardag lite enklare och mycket roligare tillsammans.", button: "Börja gratis", webAccess: "Öppna i webbläsaren" },
};

const JA: LandingV2Copy = {
  ...EN,
  nav: { features: "機能", howItWorks: "使い方", adventure: "冒険の世界", pricing: "料金", login: "ログイン", startFree: "無料で始める" },
  hero: { titleLine1: "声かけを減らし、", titleLine2: "やる気を引き出す。", subtitle: "家族の毎日のタスク・習慣・ごほうびを楽しくサポート。", ctaPrimary: "無料で始める", ctaSecondary: "アプリを見る" },
  adventureHero: { titleLine1: "小さなタスクが、", titleLine2: "大きな冒険へ。", subtitle: "特別なごほうびを用意しなくても、発見がいっぱい。", body: "ポイントを貯めて新しい世界やヒーローを解放し、自分の成長を楽しめます。" },
  integratedRewards: { ...EN.integratedRewards, title: "ポイントを貯めて、新しい世界を発見しよう。", subtitle: "120以上のヒーローと世界をアンロック。", counter: "タスクをこなすたびに、次の冒険が少しずつ近づきます。" },
  skinPreview: { ...EN.skinPreview, title: "きみのヒーロー。きみの世界。きみの冒険。", chooseHero: "ヒーローを選ぼう：" },
  legacy: { ...EN.legacy, title: "12人のレガシーヒーロー。" },
  minigames: { ...EN.minigames, title: "遊んで、学んで、発見しよう。" },
  boards: { ...EN.boards, titleLine1: "子どもには冒険を。", titleLine2: "保護者には安心を。", parentTitle: "保護者ボード", kidTitle: "子どもボード" },
  finalCta: { title: "冒険を始める準備はいい？", subtitle: "家族の毎日をもっとラクに、もっとワクワクする時間へ。", button: "無料で始める", webAccess: "ブラウザですぐ開始" },
};

const KO: LandingV2Copy = {
  ...EN,
  nav: { features: "기능", howItWorks: "이용 방법", adventure: "모험의 세계", pricing: "요금", login: "로그인", startFree: "무료로 시작" },
  hero: { titleLine1: "잔소리는 줄이고,", titleLine2: "동기는 높이고.", subtitle: "우리 가족 일상을 위한 할 일, 루틴, 보상 시스템.", ctaPrimary: "무료로 시작", ctaSecondary: "앱 살펴보기" },
  adventureHero: { titleLine1: "작은 할 일,", titleLine2: "큰 모험.", subtitle: "별도의 보상을 만들지 않아도 탐험할 즐거움이 가득해요.", body: "포인트를 모아 새로운 세계와 영웅을 잠금 해제하며 스스로 성장해요." },
  integratedRewards: { ...EN.integratedRewards, title: "포인트를 모으고 새로운 세계를 발견해요.", subtitle: "120개 이상의 영웅과 세계를 잠금 해제해 보세요.", counter: "할 일을 하나씩 끝낼 때마다 다음 모험이 한 걸음 더 가까워져요." },
  skinPreview: { ...EN.skinPreview, title: "나의 영웅. 나의 세계. 나의 모험.", chooseHero: "영웅을 선택해보세요:" },
  legacy: { ...EN.legacy, title: "12명의 레거시 영웅." },
  minigames: { ...EN.minigames, title: "놀면서 배우고 새롭게 발견해요." },
  boards: { ...EN.boards, titleLine1: "아이에게는 모험을,", titleLine2: "부모에게는 여유를.", parentTitle: "부모 보드", kidTitle: "어린이 보드" },
  finalCta: { title: "모험을 시작할 준비가 되었나요?", subtitle: "가족의 하루를 더 쉽고 신나게 만들어 보세요.", button: "무료로 시작", webAccess: "브라우저에서 바로 시작" },
};

const ZH: LandingV2Copy = {
  ...EN,
  nav: { features: "功能", howItWorks: "如何使用", adventure: "冒险世界", pricing: "价格", login: "登录", startFree: "免费开始" },
  hero: { titleLine1: "少一点催促，", titleLine2: "多一份动力。", subtitle: "专为家庭日常打造的任务、习惯与奖励助手。", ctaPrimary: "免费开始", ctaSecondary: "探索应用" },
  adventureHero: { titleLine1: "小小任务，", titleLine2: "大大冒险。", subtitle: "即使不设置自定义奖励，也有满满的探索乐趣。", body: "孩子收集积分、解锁奇幻世界与英雄角色，亲眼看见自己的成长。" },
  integratedRewards: { ...EN.integratedRewards, title: "收集积分，探索全新世界。", subtitle: "超过 120 位英雄与主题世界等你解锁。", counter: "每完成一项任务，下一段冒险就更近一步。" },
  skinPreview: { ...EN.skinPreview, title: "你的英雄。你的世界。你的冒险。", chooseHero: "选择一位英雄：" },
  legacy: { ...EN.legacy, title: "12 位传奇英雄。" },
  minigames: { ...EN.minigames, title: "在玩乐中学习与探索。" },
  boards: { ...EN.boards, titleLine1: "孩子的冒险乐园，", titleLine2: "家长的省心帮手。", parentTitle: "家长看板", kidTitle: "孩子看板" },
  finalCta: { title: "准备好开启冒险了吗？", subtitle: "让家庭日常变得更轻松、更充满惊喜。", button: "免费开始", webAccess: "在浏览器中直接开始" },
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

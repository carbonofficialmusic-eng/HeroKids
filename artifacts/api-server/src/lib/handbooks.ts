// Versioned paths allow a future handbook update without overwriting a live edition.
export const HANDBOOK_EDITION = "2026-11-20";
export const handbookFiles = {
  de: "Little-Champs-Familienhandbuch-DE.pdf",
  en: "Little-Champs-Family-Handbook-EN.pdf",
  es: "Little-Champs-Manual-Familiar-ES.pdf",
  fr: "Little-Champs-Guide-Familial-FR.pdf",
  ja: "Little-Champs-Family-Handbook-JA.pdf",
  ko: "Little-Champs-Family-Handbook-KO.pdf",
  pt: "Little-Champs-Manual-da-Familia-PT-PT.pdf",
  sv: "Little-Champs-Familjehandbok-SV.pdf",
  zh: "Little-Champs-Family-Handbook-ZH-CN.pdf",
} as const;

export function handbookObjectPath(language: keyof typeof handbookFiles) {
  return `handbooks/${HANDBOOK_EDITION}/${language}.pdf`;
}

import { en, type Dictionary } from "./en";
import { hi } from "./hi";

export type Language = "en" | "hi";

export const LANGUAGES: Language[] = ["en", "hi"];

export const dictionaries: Record<Language, Dictionary> = { en, hi };

export function getDictionary(language: Language): Dictionary {
  return dictionaries[language] ?? en;
}

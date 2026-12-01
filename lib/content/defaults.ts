import type { Mantra } from "@/lib/domain/types";

// Default mantras. Descriptions are factual and neutral; they make no spiritual or health claims.
export const DEFAULT_MANTRAS: Omit<Mantra, "createdAt" | "updatedAt" | "isFavourite">[] = [
  {
    id: "default-shri-ram",
    text: "श्री राम जय राम जय जय राम",
    description: "A devotional chant dedicated to Lord Rama, commonly recited in Hindi-speaking regions.",
    descriptionHi: "भगवान श्री राम को समर्पित एक भक्ति-मंत्र, जिसका जप हिंदी-भाषी क्षेत्रों में प्रचलित है।",
    isCustom: false,
  },
  {
    id: "default-radhe",
    text: "राधे राधे",
    description: "A devotional chant dedicated to Radha, widely used in the Braj tradition.",
    descriptionHi: "राधा जी को समर्पित एक भक्ति-जप, जो ब्रज परंपरा में प्रचलित है।",
    isCustom: false,
  },
  {
    id: "default-hare-krishna",
    text: "हरे कृष्ण हरे कृष्ण",
    description: "A chant from the Hare Krishna tradition, recited in devotion to Lord Krishna.",
    descriptionHi: "हरे कृष्ण परंपरा का जप, जो भगवान कृष्ण की भक्ति में किया जाता है।",
    isCustom: false,
  },
  {
    id: "default-om-namah-shivaya",
    text: "ॐ नमः शिवाय",
    description: "The five-syllable mantra, dedicated to Lord Shiva.",
    descriptionHi: "भगवान शिव को समर्पित पंचाक्षरी मंत्र।",
    isCustom: false,
  },
  {
    id: "default-jai-hanuman",
    text: "जय श्री हनुमान",
    description: "A devotional salutation to Lord Hanuman.",
    descriptionHi: "भगवान हनुमान को समर्पित एक भक्ति-अभिवादन।",
    isCustom: false,
  },
];

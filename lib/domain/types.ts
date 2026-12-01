// Core domain types. Dates are local calendar days stored as "YYYY-MM-DD".

export const MALA_SIZE = 108;

export type Mantra = {
  id: string;
  text: string;
  description: string;
  descriptionHi?: string;
  isCustom: boolean;
  isFavourite: boolean;
  createdAt: number;
  updatedAt: number;
};

// One record per device-day-mantra. Its id is a UUID, so records from different
// devices never collide during sync.
export type JapRecord = {
  id: string;
  date: string;
  mantraId: string;
  count: number;
  startedAt: number | null;
  lastAt: number | null;
  updatedAt: number;
  deletedAt: number | null;
};

export type MalaTheme = "saffron" | "sandalwood" | "tulsi";

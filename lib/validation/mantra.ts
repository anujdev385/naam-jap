// Validates user-entered mantras. Returns translation keys, so the UI can show the right language.
export const MANTRA_TEXT_MAX = 120;
export const MANTRA_DESCRIPTION_MAX = 300;

export type MantraErrorKey = "textRequired" | "textTooLong" | "descriptionTooLong";

export type MantraValidation =
  | { ok: true; text: string; description: string }
  | { ok: false; errors: Partial<Record<"text" | "description", MantraErrorKey>> };

export function validateMantraInput(input: { text: string; description: string }): MantraValidation {
  const text = input.text.trim().replace(/\s+/g, " ");
  const description = input.description.trim();
  const errors: Partial<Record<"text" | "description", MantraErrorKey>> = {};

  if (text.length === 0) errors.text = "textRequired";
  else if (text.length > MANTRA_TEXT_MAX) errors.text = "textTooLong";

  if (description.length > MANTRA_DESCRIPTION_MAX) errors.description = "descriptionTooLong";

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, text, description };
}

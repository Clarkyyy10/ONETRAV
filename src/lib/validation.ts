import { z } from "zod";

export function isIsoCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const optionalDateSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || isIsoCalendarDate(value), "Enter a valid date.")
  .optional();

export const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid http or https link.")
  .optional();

/** Upper bound for any single peso amount entered in a form (₱100,000,000). */
export const MAX_PESOS = 100_000_000;
/** Upper bound for quantities on cost lines. */
export const MAX_QUANTITY = 10_000;

const maxPesosMessage = "That amount is too large. Enter ₱100,000,000 or less.";

/** A non-negative peso amount with a sane ceiling. */
export const pesoAmountSchema = z.coerce
  .number()
  .finite("Enter a valid amount.")
  .min(0, "Amount can't be negative.")
  .max(MAX_PESOS, maxPesosMessage);

/** A strictly positive peso amount with a sane ceiling. */
export const positivePesoAmountSchema = z.coerce
  .number()
  .finite("Enter a valid amount.")
  .positive("Enter an amount greater than zero.")
  .max(MAX_PESOS, maxPesosMessage);

export const quantitySchema = z.coerce
  .number()
  .int("Quantity must be a whole number.")
  .min(0, "Quantity can't be negative.")
  .max(MAX_QUANTITY, `Quantity must be ${MAX_QUANTITY.toLocaleString("en-PH")} or less.`);

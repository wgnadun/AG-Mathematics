import { z } from "zod";

export const ROLES = ["student", "admin"] as const;
export const PAYMENT_TYPES = ["monthly", "recording"] as const;
export const PAYMENT_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;

/** Default recording price in minor units (LKR 100.00). Admin-editable via settings. */
export const DEFAULT_RECORDING_PRICE_MINOR = 10_000;
export const TIMEZONE = "Asia/Colombo";

/** Class grades offered. Used by the API (validation) and the web app (dropdowns/filters). */
export const GRADES = ["Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10", "Grade 11"] as const;
export type Grade = (typeof GRADES)[number];

export const billingMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

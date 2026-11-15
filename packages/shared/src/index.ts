import { z } from "zod";

export const ROLES = ["student", "admin"] as const;
export const PAYMENT_TYPES = ["monthly", "recording"] as const;
export const PAYMENT_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;

/** Default recording price in minor units (LKR 100.00). Admin-editable via settings. */
export const DEFAULT_RECORDING_PRICE_MINOR = 10_000;
export const TIMEZONE = "Asia/Colombo";

export const billingMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

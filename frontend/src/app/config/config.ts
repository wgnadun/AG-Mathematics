/**
 * PLACEHOLDER brand/contact data. Replace with real values (later: editable from
 * the admin site_content table). Nothing here is real teacher information.
 */
export const BRAND = {
  name: "Akila Gunawardhana Mathematics",
  tagline: "Mathematics · Grades 6 to 11",
  phone: "",
  whatsapp: "",
} as const;

/** Cropped logo with transparent background (served from /public). */
export const LOGO_SRC = `${import.meta.env.BASE_URL}images/logo.png`;
export const isPagesPreview = import.meta.env.MODE === "pages";

export const formatLkr = (minor: number) =>
  new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(minor / 100);

import { createClient } from "@supabase/supabase-js";
import { isPagesPreview } from "../../app/config/config";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** null until the Supabase project is configured (see apps/web/.env.example). */
export const supabase = !isPagesPreview && url && anon ? createClient(url, anon) : null;
export const authConfigured = supabase !== null;

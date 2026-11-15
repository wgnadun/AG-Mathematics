export type Bindings = {
  DATABASE_URL: string;
  SUPABASE_URL: string;
  /** Optional until set: enables admin add/remove of sign-in accounts. Server-side only. */
  SUPABASE_SECRET_KEY?: string;
  SLIPS?: R2Bucket;
  /** Public images (class covers, teacher, gallery). Separate from the private SLIPS bucket. */
  MEDIA?: R2Bucket;
  ASSETS: Fetcher;
};

export type AuthUser = { id: string; email: string; role: "student" | "admin" };

export type AppEnv = { Bindings: Bindings; Variables: { user: AuthUser } };

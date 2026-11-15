export type Bindings = {
  DATABASE_URL: string;
  SUPABASE_URL: string;
  SLIPS?: R2Bucket;
  ASSETS: Fetcher;
};

export type AuthUser = { id: string; email: string; role: "student" | "admin" };

export type AppEnv = { Bindings: Bindings; Variables: { user: AuthUser } };

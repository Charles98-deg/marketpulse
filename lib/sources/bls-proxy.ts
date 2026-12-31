const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function blsProxyUrl(resource: "calendar" | "cpi" | "employment" | "series"): string | null {
  if (!SUPABASE_URL) return null;
  return new URL(
    "/functions/v1/bls-source-proxy?resource=" + resource,
    SUPABASE_URL,
  ).toString();
}

export function blsProxyHeaders(): Record<string, string> {
  return PUBLISHABLE_KEY ? { apikey: PUBLISHABLE_KEY } : {};
}

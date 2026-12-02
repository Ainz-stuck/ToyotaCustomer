export function getSupabaseConfig(url, key) {
  if (Boolean(url) !== Boolean(key)) {
    throw new Error('Set both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, or leave both empty for demo mode.');
  }
  return url && key ? { url, key } : null;
}

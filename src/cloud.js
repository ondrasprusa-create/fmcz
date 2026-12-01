/* Přihlášení přes Google a uložená hra na serveru (Supabase).
   Klíče jsou v souboru .env.local (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY), nastavení v docs/supabase.md.
   Bez klíčů je cloud vypnutý a hra se ukládá jen do prohlížeče. */
import { createClient } from '@supabase/supabase-js';

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};
const sb = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY) : null;
const BUCKET = 'saves';
const pathOf = (user) => `${user.id}/kariera.json`;

export const cloudOn = !!sb;

export const signInGoogle = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname } });
export const signOut = () => sb.auth.signOut();

/* zavolá cb(user | null) hned a pak při každém přihlášení/odhlášení; vrací funkci na odhlášení posluchače */
export function onUser(cb) {
  if (!sb) { cb(null); return () => {}; }
  sb.auth.getSession().then(({ data }) => cb(data.session ? data.session.user : null));
  const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s ? s.user : null));
  return () => data.subscription.unsubscribe();
}

/* { data, savedAt } nebo null, když uživatel na serveru nic nemá */
export async function loadCloud(user) {
  const { data, error } = await sb.storage.from(BUCKET).download(pathOf(user));
  if (error) { if (error.status === 404 || error.statusCode === '404' || /not.?found/i.test(error.message)) return null; throw error; }
  const parsed = JSON.parse(await data.text());
  return { data: parsed, savedAt: parsed.savedAt || 0 };
}

export async function saveCloud(user, payload) {
  const { error } = await sb.storage.from(BUCKET).upload(pathOf(user), new Blob([JSON.stringify(payload)], { type: 'application/json' }), { upsert: true, contentType: 'application/json' });
  if (error) throw error;
}

export async function deleteCloud(user) {
  const { error } = await sb.storage.from(BUCKET).remove([pathOf(user)]);
  if (error) throw error;
}

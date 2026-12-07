/* Přihlášení přes Google a uložená hra na serveru (Supabase).
   Klíče jsou v souboru .env.local (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY), nastavení v docs/supabase.md.
   Bez klíčů je cloud vypnutý a hra se ukládá jen do prohlížeče. */
import { createClient } from '@supabase/supabase-js';

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};
const sb = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY) : null;
const BUCKET = 'saves';
// slot 1 je původní soubor kariera.json, další sloty kariera-2.json a kariera-3.json
const pathOf = (user, slot = 1) => `${user.id}/kariera${slot > 1 ? `-${slot}` : ''}.json`;
const namesOf = (user) => `${user.id}/jmena.json`;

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

/* obsah souboru, nebo null, když na serveru není */
async function getJson(path) {
  const { data, error } = await sb.storage.from(BUCKET).download(path);
  if (error) { if (error.status === 404 || error.statusCode === '404' || /not.?found/i.test(error.message)) return null; throw error; }
  return JSON.parse(await data.text());
}
async function putJson(path, payload) {
  const { error } = await sb.storage.from(BUCKET).upload(path, new Blob([JSON.stringify(payload)], { type: 'application/json' }), { upsert: true, contentType: 'application/json' });
  if (error) throw error;
}

/* { data, savedAt } nebo null, když uživatel na serveru nic nemá */
export async function loadCloud(user, slot = 1) {
  const data = await getJson(pathOf(user, slot));
  return data && { data, savedAt: data.savedAt || 0 };
}
export const saveCloud = (user, payload, slot = 1) => putJson(pathOf(user, slot), payload);

/* jména z osobního balíčku, aby je měl uživatel i na mobilu; vidí je jen on */
export const loadNames = (user) => getJson(namesOf(user));
export const saveNames = (user, names) => putJson(namesOf(user), names);

export async function deleteCloud(user, slot = 1) {
  const { error } = await sb.storage.from(BUCKET).remove([pathOf(user, slot)]);
  if (error) throw error;
}

/* smaže všechny soubory uživatele (kariéry, jména) a pak celý účet */
export async function deleteAccount(user) {
  const { data, error } = await sb.storage.from(BUCKET).list(user.id);
  if (error) throw error;
  if (data.length) { const r = await sb.storage.from(BUCKET).remove(data.map((f) => `${user.id}/${f.name}`)); if (r.error) throw r.error; }
  const { error: e2 } = await sb.rpc('delete_my_account');
  if (e2) throw e2;
  await sb.auth.signOut();
}

/* hlášení chyby do tabulky bug_reports; jde i bez přihlášení */
export async function sendBug(text, info) {
  const { error } = await sb.from('bug_reports').insert({ text, info });
  if (error) throw error;
}

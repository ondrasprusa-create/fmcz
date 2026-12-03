# Přihlášení přes Google a ukládání na server (Supabase)

Bez nastavení hra funguje jako dřív a ukládá se jen do prohlížeče. Když nastavení dokončíš, objeví se na úvodní stránce a v Nastavení tlačítko **Přihlásit přes Google**.

## 1. Projekt v Supabase
1. Zaregistruj se na https://supabase.com a založ nový projekt (region Frankfurt).
2. V **Project Settings → API** si zkopíruj **Project URL** a **Publishable key** (začíná `sb_publishable_`, je v **Project Settings → API Keys**).
3. V kořeni projektu vytvoř soubor `.env.local` (do gitu se nedává):
   ```
   VITE_SUPABASE_URL=https://TVUJPROJEKT.supabase.co
   VITE_SUPABASE_ANON_KEY=tvůj-anon-klíč
   ```
   Druhý člověk na projektu si vytvoří stejný soubor se stejnými hodnotami.

## 2. Úložiště pro uložené hry
V **SQL Editor** spusť:
```sql
insert into storage.buckets (id, name, public) values ('saves', 'saves', false);

create policy "vlastni kariera - cteni" on storage.objects for select to authenticated
  using (bucket_id = 'saves' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "vlastni kariera - zapis" on storage.objects for insert to authenticated
  with check (bucket_id = 'saves' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "vlastni kariera - prepis" on storage.objects for update to authenticated
  using (bucket_id = 'saves' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "vlastni kariera - smazani" on storage.objects for delete to authenticated
  using (bucket_id = 'saves' and (storage.foldername(name))[1] = auth.uid()::text);
```
Každý hráč tak vidí jen svou vlastní kariéru.

## 3. Google přihlášení
1. Na https://console.cloud.google.com založ projekt, v **APIs & Services → OAuth consent screen** vyplň název hry a e-mail.
2. **Credentials → Create credentials → OAuth client ID → Web application**.
   Do **Authorized redirect URIs** vlož adresu, kterou ukazuje Supabase v **Authentication → Providers → Google** (končí `/auth/v1/callback`).
3. Client ID a Client secret vlož v Supabase do **Authentication → Providers → Google** a zapni.
4. V Supabase **Authentication → URL Configuration** přidej do **Redirect URLs** `http://localhost:5173` (a později adresu, kde bude hra na webu).

## Jak to funguje
- Kariéra se dál ukládá do prohlížeče a po přihlášení navíc na server: 4 s po poslední změně, při zavření stránky a před odhlášením. Jdou s ní i úpravy klubů z Editoru.
- Po přihlášení na jiném počítači se kariéra načte ze serveru. Když je na serveru novější než v prohlížeči, hra se zeptá, kterou chceš hrát.
- Skutečná jména z osobního balíčku se po přihlášení uloží do `jmena.json` vedle kariéry (vidí je jen jejich majitel) a na zařízení bez balíčku se sama stáhnou. Loga a fotky se nepřenášejí.
- „Začít novou kariéru“ smaže i kariéru na serveru.
- Kód je v `src/cloud.js`.

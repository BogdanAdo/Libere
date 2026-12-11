# Evidența echipei

Aplicație web în limba română: tabel lunar al turelor, absențe CO/CP/CM/ZLP/cp, avertizare la peste 5 persoane libere, liste de prioritate pentru vacanțe și administrare privată.

## Important despre rotație

Versiunea inițială folosește un ciclu simplificat de trei zile: **Zi → Noapte → Liber → Liber → (următorul ciclu)**, ancorat la o dată și la schimbul ales. Acesta este un model de pornire pentru afișare, nu o confirmare că reproduce automat toate particularitățile unei scheme 12/24–12/48 cu mai multe grupe. Înainte de folosirea operațională, trebuie stabilite grupele, succesiunea exactă și data de la care se cunoaște schimbul fiecărei grupe.

## 1. Creează proiectul Supabase

1. Creează un proiect nou în Supabase.
2. Deschide **SQL Editor**, lipește și rulează `supabase/schema.sql`.
3. În script, înlocuiește de fiecare dată `adminul@exemplu.ro` cu e-mailul tău real.
4. În **Authentication → Providers → Email**, activează Email.
5. În **Authentication → Users**, adaugă/invită contul tău. Dezactivează sign-ups publice după ce ai creat contul de administrator.

## 2. Configurează aplicația

```bash
cp .env.example .env
```

Completează `.env` cu Project URL și anon/public key din Supabase → Project Settings → API. Adaugă și:

```env
VITE_ADMIN_EMAIL=adresa-ta@exemplu.ro
```

Nu pune niciodată `service_role` key în aplicație sau în GitHub. Cheia anon/public este destinată utilizării în browser; accesul la date este controlat de politicile RLS din SQL.

## 3. Rulează local

```bash
npm install
npm run dev
```

## 4. Publică pe GitHub Pages

1. Creează un repository GitHub numit `evidenta-echipa`.
2. În Settings → Secrets and variables → Actions adaugă:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ADMIN_EMAIL`
3. În Settings → Pages selectează **GitHub Actions**.
4. Fișierul `.github/workflows/deploy.yml` va construi și publica aplicația la fiecare push pe `main`.

Dacă numele repository-ului este diferit, modifică `base` din `vite.config.js` la `"/NUME-REPOSITORY/"`.

## 5. Cum se folosește

- Colegii deschid linkul public și pot consulta tabelul și prioritățile.
- Administratorul se autentifică în partea de jos a paginii.
- Din Administrare poate adăuga colegi și intervale de absență, poate configura data de referință a rotației.
- În Priorități vacanțe se editează datele și ordinea persoanelor.

## Limitări ale primei versiuni

- Interfața de adăugare/ștergere a angajaților și absențelor este inclusă; editarea unui interval existent se face momentan prin ștergere și reintroducere.
- Lista de prioritate salvează identificatorii angajaților; persoanele trebuie adăugate întâi.
- Avertizarea numără toate persoanele cu absență în ziua respectivă, indiferent de tip.
- Tabelul afișează turele conform modelului de rotație simplificat descris mai sus. Este necesară confirmarea ciclului real și a grupelor pentru programare exactă.

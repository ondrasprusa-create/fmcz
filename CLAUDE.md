# PRO POSTUP! – pokyny pro Clauda

Česká fotbalová manažerská hra. Celé UI je česky a s uživatelem se mluví česky. Na projektu pracují dva lidé, kteří moc neumí s gitem, takže git obsluhuješ ty (viz níže).

## Spuštění
- `npm install` (jen poprvé nebo po změně package.json), potom dev server přes preview konfiguraci **"fotbal"** z `.claude/launch.json` (port 5173). Pokud preview nástroje nejsou, spusť `npm run dev` a řekni uživateli adresu http://localhost:5173.
- Uložená hra je v localStorage prohlížeče pod klíčem `fotbalovy-manazer-cz` a je vázaná na port. Jiný port znamená jinou (prázdnou) hru. Testovací port je 5180.

## Struktura
- `fotbalovy-manazer.jsx`: celá hra v jednom souboru, ~2 MB (engine i UI). Edituj ho přímo a hledej v něm přes grep. Nečti ho celý.
- `src/match/`: 3D/2D přenos zápasu (simulace `sim/`, renderer three r186 `render/`, `MatchPitch3D.jsx`). Chyby přenosu opravuj tady, ne v jsx. Laboratoř je na `?lab=1`.
- `public/assets/match/`: CC0 modely hráčů (Quaternius).
- `data/NOTES.md`: historie návrhu a mechanik po kolech. Než měníš nějakou mechaniku, podívej se tam.
- `tools/`: importy dat (`import_facr.py`), `sim_check.mjs`, `wikimedia_pack.mjs`.
- `tests/`: `bash tests/build-engine.sh` sestaví `tests/engine.mjs`, potom `node tests/<název>.mjs`. Všechny testy mají skončit s 0 chybami.

## Pravidla
- Hra se bude prodávat bez oficiálních log a grafiky soutěží. Do repozitáře nikdy nedávej loga, fotky ani grafiku UEFA či lig. Osobní grafické balíčky patří do `data/pack/`, která je v `.gitignore`, a do hry se nahrávají v Editoru → Grafický balíček.
- Zdrojová data `data/import/` (obsahují kontakty na kluby) nejsou v gitu a kontakty se ve hře nepoužívají.
- Jemné přechody v barvách klubu (pozadí, sidebar, hero karta) nech, i když jinak design zjednodušuješ.
- Smlouvy mají jen profesionální kluby (úroveň ligy ≤ 3).
- Nikde ve hře nepoužívej tečku „·“ jako oddělovač. Místo ní piš čárku nebo položky rozděl rozložením.
- Nové obrazovky stav z prvků hry (`fm-card`, `fm-pick`, `fm-dock`, `fm-go`, barva `--acc`), ne z vlastních zelených (`emerald`) stylů.

## Git za uživatele
Uživatelé neumí s gitem, takže to děláš ty a vysvětluješ jednoduše česky:
- **Na začátku práce** (nebo když řeknou „stáhni novinky“): `git pull`.
- **Když řeknou „nahraj to“ / „ulož na GitHub“:** spusť testy, pokud se měnil engine, pak `git add -A`, commit se srozumitelným českým popisem a `git push`. Push odmítnutý kvůli novějším změnám vyřeš `git pull --rebase`. Konflikty v jsx vyřeš sám a zachovej změny obou lidí. Když si nejsi jistý, zeptej se.
- Nikdy nedělej `git push --force` a nemaž cizí změny.

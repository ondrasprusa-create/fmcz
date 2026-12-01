# PRO POSTUP! – fotbalový manažer

Česká fotbalová manažerská hra: od okresu po Ligu mistrů. Hraje se v prohlížeči.

---

## Návod pro kamaráda: jak hru rozjet ve svém Claudovi

Nemusíš umět programovat ani s GitHubem. Skoro všechno za tebe udělá Claude. Ty jen klikáš a píšeš mu česky.

### 1. Co budeš potřebovat (jednou)

1. **Účet na GitHubu.** Zaregistruj se zdarma na https://github.com/signup a pošli Ondrovi své uživatelské jméno.
2. **Pozvánku do projektu.** Ondra tě přidá (na GitHubu: Settings → Collaborators → Add people). Přijde ti e-mail, ve kterém klikni na **Accept invitation**. Bez toho nebudeš moct nahrávat svoje změny.
3. **Aplikaci Claude** pro Mac nebo Windows: https://claude.ai/download. Přihlas se a nahoře přepni na záložku **Code**.
4. **Node.js:** stáhni verzi **LTS** z https://nodejs.org a nainstaluj ji (pořád jen „Další“). Hra díky tomu poběží na tvém počítači.
5. Na **Macu** možná vyskočí okno, že je potřeba nainstalovat „vývojářské nástroje příkazového řádku“ (kvůli gitu). Klikni na **Instalovat**.
   Na **Windows** nainstaluj ještě Git z https://git-scm.com/download/win (pořád jen „Next“).

### 2. Stažení projektu (jednou)

V Claudovi na záložce **Code** vyber jako pracovní složku třeba svoji domovskou složku nebo Dokumenty a napiš:

> Naklonuj https://github.com/ondrasprusa-create/fmcz.git do složky FM, nainstaluj závislosti a spusť hru.

Claude projekt stáhne a hru spustí. Když se zeptá na povolení, povol to.
Při prvním nahrávání na GitHub se ti otevře okno s přihlášením na GitHub. Přihlas se.

Potom si v Claudovi otevři novou session (konverzaci) **přímo ve složce FM**. Claude si v ní sám přečte soubor `CLAUDE.md` a bude vědět, jak projekt funguje.

### 3. Každodenní práce

| Co chceš | Co napíšeš Claudovi |
|---|---|
| Začínáš pracovat | **„Stáhni novinky z GitHubu a spusť hru.“** |
| Chceš něco změnit | Normálně popiš, co chceš, třeba *„Přidej do přestupů filtr podle věku.“* |
| Hotovo, chceš to sdílet | **„Nahraj to na GitHub.“** |

**Zlaté pravidlo:** vždycky nejdřív *stáhni novinky*, až pak měň. A když skončíš, *nahraj to*. Pracujete oba ve stejném velkém souboru, takže čím častěji se stahuje a nahrává, tím méně se změny „pohádají“. Když se to stane, Claude to vyřeší.

### 4. Hraní

- Hra běží na adrese **http://localhost:5173**. Claude ti ji otevře.
- Uložená hra je jen ve tvém prohlížeči. Ondra ji nevidí a ty nevidíš jeho. Hru můžeš přenést přes Nastavení → Export / Import uložené hry.
- Loga a fotky hráčů v projektu nejsou. Hra je bez nich záměrně, protože bude komerční. Osobní grafický balíček (soubor `.json`) ti může Ondra poslat zvlášť. Nahraje se v Editoru → Grafický balíček. **Nikdy ho nedávej na GitHub.**

### 5. Když něco nejde

Napiš Claudovi, co se stalo, nebo mu vlož screenshot. Například:
- *„Hra se nenačte, oprav to.“*
- *„Nahrání na GitHub nefunguje, co s tím?“*

---

## Pro vývojáře

```bash
npm install
npm run dev          # http://localhost:5173
bash tests/build-engine.sh && node tests/negotiation.mjs
```

Podrobnosti najdeš v `CLAUDE.md` a v historii mechanik v `data/NOTES.md`.

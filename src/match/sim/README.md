# src/match/sim – simulace dění na hřišti (bez rendereru)

Čisté ES moduly bez three.js a Reactu. Engine (`simulateMinute` v `fotbalovy-manazer.jsx`) dál rozhoduje,
**co** se v minutě stane (`m.events`); tahle simulace to věrohodně **odehraje** pohybem hráčů a míče tak,
aby minuta skončila přesně danou událostí (správný střelec `p`, asistent `a`, hlavička/z dálky/penalta,
gól/zákrok/mimo/tyč, ofsajd, faul + karta, zranění, střídání, poločas).

## API

```js
import { createPitchSim } from './sim/sim.js';

const sim = createPitchSim(match, { seed, trace });   // seed: číslo (deterministický průběh), trace: true = sim.trace pro ladění
// každý snímek:
sim.sync(match);            // levné, když se match nezměnil; volat vždy, když přijde nový objekt (minuta, střídání, taktika)
sim.step(dtSec, ctl);       // ctl = { running, speed, vmode: 'key'|'ext'|'full', done, onHud, frozen, slow } – stejný objekt jako dřív directorTick
sim.state                   // čti v rendereru (neměň)
```

* `ctl.done()` se zavolá **právě jednou**, když doběhne fáze aktuální minuty (`state.done`) a platí
  `ctl.running && match.status === 'live' && !match.paused` – stejně jako `directorTick`.
* `ctl.frozen` = čas simulace stojí (taktické okno); `step` nic nemění.
* `ctl.slow` – automatické zpomalení u klíčových momentů (`autoSlowCheck` přenesený z jsx; smí nastavit `ctl.speed = 1`).
* `ctl.onHud({ caption, shown, idle })` – volá se jen při změně (jako `hudPing`).
* Přeskok o víc minut (např. simulace do konce) = **střih**: hráči a míč se přenesou, `state.cut` se zvýší o 1
  (renderer má v tu chvíli vypnout interpolaci / udělat prolínačku). Jinak se nic nikdy neteleportuje.

### Tempo
Simulační čas `state.t` běží při 1× v reálném čase (přihrávky 10–20 m/s, dlouhé míče ≤ 24, střely 25–32,
hlavičky 13–17, hráči ≤ 9,4 m/s se zrychlením ~4–5 m/s²). Násobek času `state.scale`:
`full` = speed; `ext` = speed, klidné pasáže ×1,4; `key` = klíčové pasáže 1×, klidné ×1,6·speed.
`step` si krok rozdělí na vnitřní kroky ≤ 1/50 s, takže fyzika nezávisí na fps ani rychlosti.

## `sim.state`

Souřadnice v metrech: `x ∈ [-52.5, 52.5]` (domácí útočí do **+x**), `z ∈ [-34, 34]`, `y` nahoru.
Hráč smí kvůli autu / rohu / oslavě vyběhnout max. ~4 m za čáru, míč za čarou se zastaví o reklamy (±3,6 m)
a v síti (hloubka 1,9 m).

```
t                      simulační čas v sekundách (všechny „until“ níže jsou v tomto čase)
scale                  aktuální násobek času
tick, minute           tick/minuta, kterou právě přehrává
players{id}            { id, side, num, slot, name, h, ft, nat, x, z, vx, vz, heading, speed, action,
                         injured, leaving }
                         heading = úhel atan2(z, x) v rad (0 = směr +x); speed = |v| m/s
                         action  = null | { type, t0, dur, dir, foot, side, high }
                           type: pass|shot|header|cross|tackle|slide|dive|catch|throw|celebrate|trap
                           t0/dur v state.t; dir = světový úhel akce (kam letí míč / kam skáče brankář);
                           foot 'L'|'R' (kopy); side 'L'|'R' u robinzonády (vzhledem k heading: L = heading+90°);
                           high = vysoký míč / vysoký zákrok
                         leaving = odchází ze hřiště (střídání, červená) – po dojití k čáře zmizí;
                         nový hráč se objeví na postranní čáře u lavičky (x≈∓3, z = −34) a doběhne na místo
ball                   { x, y, z, vx, vy, vz, owner, kind }   kind: dribble|held|pass|through|lofted|cross|throw|
                         restart|shot|header|null; owner = id hráče, který míč má u nohy / v rukou
possession             'home'|'away'|null
setpiece               null | { type: kickoff|goalkick|throw|corner|free|penalty, side, x, z, taker }
focus                  null | { id, side, until, celeb? }   – koho má kamera sledovat
celeb                  null | { side, id, until }
cards                  [{ id, color, until }]
overlay                null | { text, sub, team, goal, tone, until } – „GÓÓÓL!“, „PENALTA!“, „OFSAJD“, „POLOČAS“…
caption                null | { id, text, kind, side, minute, extra } – text události až ve chvíli, kdy ji přenos ukazuje
shown / pending        skóre na tabuli (mění se až při oslavě gólu) / skóre po této minutě
netShake               null | { side: 1 (branka na +x) | 0 (na −x), until }
attack                 strana, která v této minutě útočí
bigUntil               do kdy jde o velkou šanci / penaltu (TV kamera přibližuje)
done                   fáze minuty doběhla (čeká se na další minutu)
cut                    počítadlo střihů (viz výše)
```

## Moduly

| soubor | obsah |
|---|---|
| `pitch.js` | rozměry, `u/l` týmové souřadnice (u = x·d, d = +1 domácí / −1 hosté), RNG |
| `port.js` | formace (kopie `FORMATIONS`), `tacOf`, `active`, `keyMoment`, `autoSlowCheck`, `hudPing` z jsx |
| `ball.js` | fyzika míče (valení s konstantním třením, let bez odporu → přesné výpočty kopů), síť, čáry |
| `agents.js` | řízení hráče (max. rychlost, zrychlení, brzdění) + předpověď pohybu pro přihrávky s předstihem |
| `shape.js` | rozestavení v držení / bez míče (výška a šíře bloku z taktiky), ofsajdová linie, presink 1–2 nejbližších, krytí, nabídky, náběhy, brankář (osa míč–střed branky, libero), standardky |
| `decisions.js` | výběr přihrávky (volná linie, prostor, postup), přihrávka na náběh, zachycení přihrávky |
| `planner.js` | minuta → beaty (rozehrání, faul/karta, zisk míče, kombinace, centr, střela, oslava…) a jejich provedení |
| `sim.js` | `createPitchSim`, `sync`, `step`, převzetí míče, výkopy, aut/roh/odkop automaticky po zahrání za čáru |

## Kontrola

`node tools/sim_check.mjs [--matches 24] [--seed 7] [--verbose] [--out <složka>]` sestaví engine z jsx
(esbuild z `node_modules`, výstup do dočasné složky; jsx se nemění), odehraje zápasy všemi režimy a rychlostmi
a ověří: rychlosti hráčů a míče, délku týmu, ofsajdy, teleporty, že každá minuta skončila správnou událostí
se správným hráčem, délku fází, `done()` jednou za minutu a chování `frozen` / pauzy / střihu / 8×.
Ladění konkrétní minuty: `--matches 5 --only 4 --dump 47,48 [--watch t0,t1]`.

Rychlý pohled shora: `src/match/dev/SimView.jsx` (canvas, stejné props jako `MatchPitch2D`).

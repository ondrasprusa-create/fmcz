# Research status (survives compaction)
T1 2026/27 (16): Slavia, Sparta, Plzeň, Baník, Liberec, Jablonec, Boleslav, Sigma, Hradec, Bohemians, Teplice, Pardubice, Slovácko, Zlín, Zbrojovka, Artis — ALL SAVED (t1_*.txt)
T2 FNL: saved Dukla,Karvina,Opava,Jihlava,Pribram,Zizkov,Usti,CeskaLipa,Taborsko,Prostejov,Kladno,Trinec,Vlasim (some ? ages); Kromeriz+SlaviaB+BanikB generated
Format: Name|G/D/M/F|age(~=estimate)|NAT
Some first names (Slovácko/Zbrojovka/Artis) completed by me (source had surnames only).
Next: league lists T3 (ČFL A, ČFL B, MSFL), T4 (Divize A-F), T5 (14 KP) -> leagues.txt
Then: rewrite game (pyramid + 2D match), test, republish slug 4715844e-2e03-4541-9350-fdf853b72d54 base 1795185550-6f8d
LEAGUES ALL SAVED: leagues_t3.txt (ČFL A,B,MSFL), leagues_t4.txt (Divize A-F), leagues_t5.txt (14 KP). T1/T2 from t1_*/t2_* files.
## DESIGN (decided)
- Pools: T1[1.liga 16], T2[FNL 16], T3: Bohemian pool [ČFL A, ČFL B] 16 each + MSFL 18; T4 Divize A-F 16; T5 14 KP (size varies, min 10, overflow -> regional pool).
- Promotion counts: T2->T1 2; each T3 ->T2 1; each divize 1 (A,B,C -> Bohemian pool; D,E,F -> MSFL); each KP 1 -> divize by region.
- Relegation counts computed top-down so pool sizes return to target (T1 rel 2, T2 rel 3...). Club region code (PHA STC JHC PLK KVK ULK LBK HKK PAK VYS JHM OLK ZLK MSK) decides destination. region->divize: JHC,PLK->A; KVK,ULK,PHA,STC->B; LBK,HKK,PAK->C; VYS,JHM->D; ZLK,OLK->E; MSK->F. T2 rel: Moravian(VYS,JHM,OLK,ZLK,MSK)->MSFL else Bohemian pool (split A/B: PHA,STC,JHC,PLK,KVK prefer A).
- Reserve teams (name ends ' B'/' C', parent = name w/o suffix) can't be promoted to tier <= parent tier.
- Squads materialized for T1, T2, user league (+ any club once materialized). Others: strength number only, quickSim (Poisson).
- Results stored compactly per league: res[round] = [hg,ag,...]; fixtures regenerated deterministically (circle method on league.clubs order).
- OVR: club base by tier (T1 64-76, T2 ~58, T3 ~52, T4 ~46, T5 ~41) + age curve + name-hash noise + star boost list. Value base 1.15.
- 2D canvas match: phase per minute from that minute's events; modes Klíčové momenty / Celý zápas / Okamžitě; speeds; onPhaseDone steps engine.

# ROUND 3 (user msg 2026-11-20 18:37): real data + profiles + B-teams + Euro cups
v2 PUBLISHED: artifact version 1795195216-36fc (slug 4715844e-2e03-4541-9350-fdf853b72d54). Build: bash /home/claude/gen/assemble.sh (patches p1..p6 on gen/v1-backup.jsx + gamedata) then build cmds in build/.
PLAN v3 (new patch files p7..p10 appended to assemble loop):
- p7 profile: p.sd seed,p.h,p.ft(P/L/O),p.pa,p.tr traits; playerAttrs(p) deterministic (fin,pas,dri,fir,cro,dec,ant,wor,lea,pac,sta,str,hea; hea uses height). KNOWN czech overrides gen/known.txt. Traits: dalka,ofsajd,tvurce,tvrdy,sobec,centr,klicky,vzduch -> engine effects (shot weight, offside event, chance, assists, fouls, headers). CA = ovr field (relabel OVR->CA in UI). PA growth at season start + mid-season ticks.
- p8 reserve: g.reserveId (user club's B team from RESERVE_PARENT); squad kept, B matches give apps/bapps; tab "A-tým / B-tým" move players one click.
- p9 euro: gen/euro.txt real European squads (knowledge mid-2026); g.euro {comp LM/EL/KL, 36 teams, league phase 8/8/6 md after league rounds, KO two-legged, final}; qualification by L1 pos (1 LM,2 EL,3-4 KL; season1 by base rank). Prize money real-ish. Tab "Evropské poháry".
- p10 UI: PlayerModal (profile, attrs bars, traits), tabs.
v3 PUBLISHED version 1795197475-bfb4 (profiles, B-team tab, euro cups). Patches p1..p9.
- v4 (taktika: volný editor, pokyny) PUBLISHED version 1795198334-abec

# ROUND 5 (user msg 2026-11-20 19:18): preseason tourney + friendlies + euro (real seeding, bracket)
Plan: new patch p11_calendar.txt appended to assemble loop. Zápasová kondice (sharpness p.sh), přípravný turnaj 4 týmy, přátelák kdykoliv, euro koeficienty/koše + pavouk.
REAL DATA 2026/27 (web): LM pots P1 psg,bayern,realmadrid,liverpool,inter,mancity,arsenal,barcelona,atletico | P2 dortmund,roma,sporting,astonvilla,porto,manutd,brugge,betis,psv | P3 feyenoord,lille,bodo,napoli,leipzig,villarreal,fenerbahce,shakhtar,galatasaray | P4 SLAVIA,slovan,stuttgart,aek,lask,como,lens,viking,sabah
EL P1 leverkusen,benfica,juventus,milan,lyon,az,olympiacos,realsociedad,marseille | P2 ferencvaros,PLZEN,unionsg,dinamozagreb,salzburg,celtic,SPARTA,rennes,anderlecht | P3 sturm,lech,palace,bournemouth,sunderland,celje,jagiellonia,omonia,celta | P4 hoffenheim,besiktas,torreense,beersheva,nec,ofi,lillestrom,levski,ararat
KL P1 atalanta,braga,ajax,freiburg,monaco,kodan | P2 midtjylland,crvenazvezda,gent,panathinaikos,pafos,brighton | P3 lugano,getafe,kups,twente,lincoln,borac | P4 sinttruiden,brann,hearts,kairat,trabzonspor,craiova | P5 riga,hajduk,JABLONEC,nordsjaelland,aarhus,interescaldes | P6 thun,cska,zalgiris,mjallby,iberia,egnatia
CZ routes S1: Slavia LM LP; Sparta LM Q3 v Lyon (lost→EL); Plzeň EL PO v Crvena zvezda (won); Hradec EL Q2 Tromsø(won), Q3 Beşiktaš(lost)→KL PO Panathinaikos(lost); Jablonec KL Q2 Varaždín, Q3 RFS, PO Rangers (won).
Real LP opps: Slavia H Lens,A Sabah,A Fener,H Arsenal,H Villarreal,A Bayern,A Porto,H AstonVilla | Sparta A Ararat,H Lillestrom,A Olympiacos,H Bournemouth,H AZ,A Salzburg,A Palace,H Rennes | Plzeň H UnionSG,A Ferencvaros,H Levski,A Lillestrom,H Benfica,A Bournemouth,A RealSociedad,H Jagiellonia | Jablonec A Freiburg,H Brighton,A Riga,H Lugano,A Trabzonspor,H Iberia
Access list (game, CZ rank 9): 1 LM LP; 2 LM Q3(LP)→PO, losers EL LP; 3 EL PO, loser KL LP; 4 EL Q2→Q3→PO (Q2 loser KL Q3, Q3 loser KL PO, PO loser KL LP); 5 KL Q2→Q3→PO.
Slots(after league round): Q2 1,2 Q3 3,4 PO 5,6; draw at 6; LM/EL LP 7,9,10,12,13,14,15,15; KL LP 9,10,12,13,14,15; KO po 17,18 r16 20,21 qf 23,24 sf 26,27 f 30 (endSeason deferred until extras done).
p11 design: g.cups {season, quals[], drawn, comps{LM,EL,KL:{teams(pot order),tab,md,ko{po,r16,qf,sf,f},champion}}, user{comp,alive,queue[],log[],earned,result}}, g.coef{id:val}; g.pre (preseason 4-team tourney); g.friendlies[]; p.sh sharpness; dueExtra(g) unified (euroDue/euroFixture/advanceEuro become dispatchers). New tab Kalendář with "Domluvit přátelské utkání".
Detailed new squads in euro.txt: manutd, roma, leipzig, villarreal, lyon, lens, palace, bournemouth, brighton, realsociedad, freiburg, stuttgart, monaco. Rest = lite clubs (generated names by country).
STATUS r5: p11_cups/p12_calendar/p13_ui written & assembled; headless OK (4 seasons, lower leagues, migration). CZ_CUP_PENALTY=3 for AI cup sims. NOTE: E.simulateToEnd returns NEW object (use return value). Next: browser build + Playwright, publish base 1795198334-abec.
- v5 (kalendář, přípravný turnaj, přáteláky, zápasová kondice, reálné nasazení pohárů, pavouk) PUBLISHED version 1795200543-27f0
- v6 3D (three r128 via cdnjs, shim three-shim.cjs, mock testkit/three-mock.js, p14_3d) built & tested with mock; publishing
- v6 PUBLISHED version 1795201743-6338 (3D přenos)

# ROUND 7 (2026-11-21 20:13): FM-style UI overhaul -> new patch p15_fm.txt
Sidebar (Domů, Schránka, Kádr, Taktika, A/B tým, Kalendář, Soutěže, Přestupy, Klub a finance), club-colour theme (CSS vars), glass cards, game date + POKRAČOVAT, SVG crests & avatars, new Dashboard grid, Inbox screen, Club&finance screen.
- v7 FM UI (p15_fm) built & tested
- v7 PUBLISHED version 1795289275-efb8 (FM UI)

# ROUND 8 (2026-11-21 20:29): realism -> patch p16_real.txt
Manager profile (name, nat, spec: taktik/motivator/mladez), phase labels (Přípravné období), round1 late July, daily processing (processDay) w/ stop on important msgs, inbox: scout report, medical, offers w/ negotiate, press questions (3 answers), injuries typed 1-4 wks, 4 yellows/red = 1 match ban, budgets transfer/wage with slider, realistic CZ wages.

## Kolo 8 – realistické mechaniky (HOTOVO, publikováno 1795291528-f773)
- patche gen/p16_real.txt (engine) + gen/p16_ui.txt (UI), v assemble.sh
- profil trenéra (g.manager {name,nat,spec}), souhra g.souhra (cohFactor v buildMatchTeam), motivátor comeback v ratio, mládež v developmentTick/youthGrowth
- kalendář: start 1.7., 1. kolo sobota od 25.7., přípravné zápasy od 11.7. krok 3 dny; seasonPhase() v TopBaru
- processDay/advanceDays/catchUpTo: mzdy v pondělí, sponzoři+TV 1. v měsíci, zranění po dnech (injDays/injType), okna 1.7.–1.9. a 7.1.–20.2., nabídky jen v okně (expDate), skaut D-2, tisková D-1 (imp:true = zastaví Pokračovat)
- respondPress/resolvePress (sliby), negotiateOffer (+10/25/50 %), karty: 4 ŽK = 1 zápas, ČK = 1 zápas (pohárová ČK bez ligového trestu)
- mzdy: fairWage = 1800*1.135^(CA-50)*mult (big3 4.5, L1 2.5, L2 1.6, L3 1.2, L4 0.7, L5 0.5); financeBase = férové mzdy top 26 + B; g.budget {transfer, wage}, setWageBudget
- testy: build/t16/sim.mjs, ratio.mjs, ui.mjs, ui2.mjs – 0 chyb

# ROUND 9 (2026-11-22 20:53): "přidej víc lig z celého světa, top 30, reálné kluby a hráči, min. 1.–3. liga"
User chose: hratelné všude + hvězdy skutečné (zbytek generovaný podle národnosti).
Plan: gen/world/*.txt (per country: @CODE|Czech name|wage t1,t2,t3|access|local|abroad ; #tier|full|short|rr=|up=|hi-lo ; club lines name|tokens: #c1 #c2 base id= w= b=parent st= n= s= ; "* Name,P,age,ca,NAT; ..." stars) -> gen/compile_world.mjs appends to build/gamedata.js (LEAGUE_DEFS.push, Object.assign INITIAL_LEAGUES/RESERVE_PARENT, WORLD_CLUB_ROWS, WORLD_STARS, WORLD_COUNTRIES, WORLD_NAMES).
Patches p17_world.txt (engine) + p17_ui.txt. Countries: CZE + ENG ESP GER ITA FRA POR NED BEL TUR SCO AUT SUI GRE DEN NOR SWE POL CRO SRB SVK HUN UKR ROU BRA ARG USA MEX JPN KSA.
Verified 2026/27 (web): PL +Coventry,Ipswich,Hull −WestHam,Burnley,Wolves; Champ +Bolton,Cardiff,Lincoln −Oxford,Leicester,SheffWed; LaLiga +Racing,Depor,Málaga −Mallorca,Girona,Oviedo; BL +Schalke,Elversberg,Paderborn −Wolfsburg,Heidenheim,StPauli; 2.BL +Osnabrück,Cottbus −Münster,Düsseldorf; 3.Liga +FortunaKöln,Großaspach,Meppen,Würzburg; SerieA +Venezia,Frosinone,Monza −Pisa,Verona,Cremonese; SerieB +Vicenza,Arezzo,Benevento,Ascoli −Bari,Reggiana,Spezia,Pescara; L1 +Troyes,LeMans −Metz,Nantes; L2 +Dijon,Sochaux −Amiens. Others = memory (~2025/26).
- r9 IMPLEMENTED: p17_world (COUNTRY_BY_CODE/LIST/GROUPS, clubNation/userNation/isHome/topLeagueOf, isDetailed = user lg or tier<=2 of user country, lgStats/relZone/prizeScale, natPick, ACCESS keys A F N P B C T M L X, rr 1/2/3/4 pairings (RR_CACHE 400), spreadDates w/ midweeks, materializeClub (EURO_SQUADS > REAL_SQUADS > CZE generate > stars+generateSquadFor, GEN_OFFSET 2.1, euro fill youth base-9), generateFields w/ per-nation caps, g.lastTop{cc:[ids]}, wageMult per country*wf, calcValue steeper >70 (×1.12^(ovr-70)), ensureV7 migration (adds leagues, simulates played rounds), EXPECT.spice for non-UEFA) + p17_ui (StartScreen country chips, LeagueScreen country select, ClubModal "Načíst soupisku", FriendlyModal by country, cups "Naši zástupci", fmtMoney mld.)
- names: gen/world/names2.txt union into WORLD_NAMES ("=CODE" resets), runtime union with CUP_NAMES; uniqueName 150 tries
- tests: build/t17/{calib,sim,cups,mig,names,ui}.mjs – 0 errors

# ROUND 10 (2026-11-22 22:26): realističtější 3D přenos -> patch gen/p18_3d.txt
- měřítko 1:1 (hráč ~1,8 m dle p.h, míč r = 0,11 m, klasický vzor komolého dvacetistěnu v ballTexture), stín míče (blob + shadow map), rotace přes rotateOnWorldAxis
- postava: kosti root>pelvis>(hip>knee, upper>shoulder>elbow), díly sloučené do geometrií s barvami vrcholů (figureParts/mergeGeos, 1 materiál), účesy dle lookOf (národnost -> pleť/vlasy/vousy), kopačky v barvách, stulpny s lemem, číslo na zádech
- animateFigure: běh dle rychlosti (stehna/kolena/paže/lokty, náklon, poskok), natáčení k míči, kop s nápřahem (st.kicks, míč vyletí po zpoždění D v directorStart), skok/hlavička, robinzonáda brankáře (roll+shift+lift), střeh, držení míče, oslavy, gesta trenéra, praporek asistenta
- stadion: standBuild (ExtrudeGeometry stupňů, diváci jako alpha-test quady po řadách, schodiště v uličkách, zábradlí, VIP pás + LED ribbon, střecha s ocelovou konstrukcí a světelným pásem), lavičky s náhradníky (sloučená statická geometrie) + trenéři v technické zóně, LED mantinely se scrollem, stožáry, velkoplošná obrazovka se skóre
- trávník: MeshStandard + roughnessMap pruhů + průhledná detailní textura trávy; brány s texturovou sítí (vyboulení zadní stěny po gólu); FogExp2 + sky dome; 2 stínová světla PCFSoft (mobil 1)
- kamera: smooth-damp, TV blíž (py16 pz47 fov26), šance -> přiblížení k vápnu (fov19), oslava -> střelec; window.__fmCam = debug hook (jen testy)
- štítek FM26 (číslo v barvě dresu + příjmení, šance = jantarový rámeček, brankář při střele)
- testy: build/testkit/three-lite.js (reálné geometrie r128 + malíř do 2D canvasu, __liteDraw/__liteFreeze), build/t18/{view,close,full,nocdn,count}.mjs; t16/t17 UI testy přepnuty na three-lite – 0 chyb

## Kolo 11 – zápasový HUD ve stylu FM26 (verze 1795387317-422b)
- Patch gen/p19_hud.txt (assemble.sh: … p18_3d p19_hud). Ikony navíc: Megaphone, Rocket, Wind, Timer, Video, ChartColumn, ChevronDown/Up, Settings2, SkipForward.
- Engine: m.tick/m.extra/m.added (nastavený čas 1.–5′ / 2.–8′, silent zápasy 0), clockOf/evClock/mTick; xG ve stats (xgP = pg vzorec, penalta 0.76); živé hodnocení e.rt (rate(), 3–10, start 6.5±0.25); čísla dresů numberTeam (BR 1, pole 2–11, lavička 12+); SHOUTS povzbudit/zatlacit/zklidnit (doShout, 10 ticků, T.shout, T.shoutDrain); AI pokřikuje pozdě; playerOfMatch podle hodnocení.
- Smyčky simulateToEnd/simulateSilentMatch: for i<160 && status!=='finished'.
- Režisér: fáze podle ticku, stepSpeed (key: šance 1×, jinak 4× base; ext: šance base, jinak 2×; full: base), st.sp, attachCaptions (v 'key' bez 'play'), st.shown/pending (skóre bez spoileru), hudPing → onHud({caption, shown, idle}). Hvizd „POLOČAS“ jen při Konec-hvizdu.
- UI: MatchScreen = .fm-stage (výška 100svh − topbar), TvScoreBar, StatsWidget (sbalitelný), ovládací panel (režimy, 1/2/4×, ⏭, kamery TV/Taktičtější/Za brankou/2D klasika), upozornění+TvCaption+TouchlineBar (FitRing, ratingTone) + Taktika a střídání (drawer s MatchTacticsPanel, pauzuje) + pokřiky. TopBar na kartě Zápas skrývá živý čip i fm-continue, dokud zápas neskončí.
- Testy: build/t19_hud.mjs W H (three-lite, snap s __liteDraw/__liteFreeze), t19_eng.mjs (engine), mk-engine export + playerOfMatch, doShout, clockOf, SHOUTS, addedTime.

## Kolo 12 – taktické okno během zápasu (verze 1795390686-7357)
- Patch gen/p20_tactics.txt (assemble.sh: … p19_hud p20_tactics). Ikony navíc: GripVertical, Undo2.
- MAX_SUBS 5 (přípravné/přátelské 9). STYLES.vabank (att 1.4, conc 1.36, drain 1.22). Riziko zranění vyšší pod 65 % kondice (tiredF 1.5).
- applyMatchPlan(m, side, plan {subs[{out,in}], pos{id:{slot,role,sx,sy}}, formation, style, tac}) – doSub + pozice + taktika, jedna událost 'tactic'.
- Zmrazení: m.freeze (nastaví pauza/otevření okna), MatchScreen frozen = live && paused && freeze → ctl.frozen; vclock() virtuální čas v 3D i 2D smyčce. Úrazová pauza (bez freeze) nechá dohrát fázi. lineupSig v directorTick → okamžitý syncPlayers po potvrzení.
- TacticalOverlay (fixed z-70, blur): návrh makeDraft/draftSwap/draftMove/draftSub (sloučení řetězení)/draftUndo/draftFormation (greedy podle vzdálenosti)/freeSlotsOf (při vyloučení). Drag&drop přes pointer events (data-drop pitch:/bench:/slot:, na dotyku u lavičky jen úchyt data-handle, autoscroll), klik-výběr, ghost s vhodností (posFactor → 100/85/70/35 %). Hřiště na lg měřené ResizeObserverem. QuickTactics: mentalita (Opatrná/Vyvážená/Útočná/Vabank), tempo 30/50/75, výška presinku (press+line 25/35, 50/50, 80/68), protiútoky. Potvrdit = applyMatchPlan + spuštění (i z poločasu), Zrušit/Esc = zahodit a obnovit předchozí běh.
- fitHex: >75 zelená, 60–75 oranžová, <60 červená. Segmented se 4+ volbami na mobilu v mřížce 2×2.
- build-css.mjs: extraktor kandidátů nově bere i arbitrární hodnoty se závorkami a čárkami (grid-cols-[…minmax(0,1fr)…]).
- Testy: build/t20_ui.mjs W H (freeze 2D, drag, klik, prohození, rozestavení, potvrzení, zrušení, Esc), t20_eng.mjs, t20_red.mjs, t20_tacscreen.mjs.

## Oprava 12b – ikony pro claude.ai (verze po 1795390686-7357)
- claude.ai má starší lucide-react: neexistují House, ChartLine, ChartColumn, Binoculars. assemble.sh je po patchích přejmenuje na Home, LineChart, BarChart3, Search; gen-shim.mjs mapuje staré názvy zpět na react-icons/lu (LuHouse, LuChartLine, LuChartColumn).
- Do budoucna nepoužívat ikony s novými názvy (House*, Chart*, Binoculars…), případně je přidat do mapy v assemble.sh.

## Kolo 13 – desktopové rozložení FM26 bez scrollování okna (verze 1795537017-75b5)
- Patch gen/p21_layout.txt (assemble.sh: … p20_tactics p21_layout) + gen/compat_css.py: assemble vygeneruje čisté CSS pro všechny Tailwind třídy s libovolnou hodnotou (text-[11px], z-[70], grid-cols-[…]…) a vloží ho do GLOBAL_CSS před .fm-root{ (zpětná lomítka zdvojená kvůli template literálu) → funguje i v claude.ai bez Tailwind kompilátoru.
- Kostra: root .fm-app (100dvh, overflow hidden) → flex: Sidebar (.fm-sidebar 190 px, md+) | sloupec: TopBar (.fm-topbar-h 52 px: znak, klub/stránka, pokladna+vedení od lg, datum, POKRAČOVAT) + MobileNav (<md) + main (overflow-y-auto, p-3). FILL_TABS (prehled, taktika, kadr, schranka) mají na lg main overflow-hidden a obsah h-full; ostatní obrazovky rolují uvnitř main (patička s poznámkou jen u nich).
- Domů: grid 12×2 na lg – NextMatchCard (měřené tělo: tight/roomy, Další program z upcomingItems, forma FormDots) 7 | LineupStatusCard (mini hřiště .fm-mini-xi, kondice/morálka/zápasová kondice, zranění/tresty, opory, unavení) 5 | LeagueMiniCard (počet řádků podle výšky, forma puntíky) 7 | InboxFinanceCard (počet zpráv podle výšky + finance) 5. Pozvánka na turnaj = PreseasonBanner (jedna řádka).
- Taktika: TacticsScreen (lg 4/4/4, xl 3/5/4): vlevo rozestavení + mentalita 2×2 + TacticsPanel part="sliders" compact + part="team"; uprostřed FormationEditor s size (roztažený na výšku, data-slot, dropSlot); vpravo lavička (data-zone=bench) a ostatní (data-zone=rest) – SquadListRow, drag&drop pointer events (na dotyku za úchyt), klik hráč→pozice i pozice→hráč, přetažení mezi lavičkou a ostatními = toggleBench. Kádr: tabulka na výšku s vnitřním scrollem a sticky hlavičkou. Schránka: dva panely s vlastním scrollem.
- Styl: pozadí #0b0f17 s jemným klubovým nádechem, .fm-card = slate-900/80 + blur + border white/10 + ostré stíny, cardCls rounded-xl, tabular-nums globálně, sidebar s akcentem aktivní položky, tenký akcentní proužek pod horní lištou. Zápasová scéna .fm-stage = 100dvh − 52 px − 1.5rem (md+).
- Testy: build/t21_layout.mjs W H [taby] (scroll okna/main), t21_tac.mjs (drag/klik na taktice). t16/t17 testy čtou podtitul lišty přes 'header .truncate.text-xs'.

## Kolo 14 (publikováno 1795539263-9ee1)
- Profil hráče = modální okno w-[94vw] max-w-5xl h-[84vh], grid 12 (3/6/3); kompaktní režim (useBoxSize, body < 668 px) – vodorovná hlavička, menší CA/PA, statistiky 4×1. Bez přetečení sloupců od 1100×760 výš.
- Otevírá se z: Kádr (klik na řádek), Taktika, B-tým, Přestupy (trh + prodej), Trénink, Mládež. Akce: Přeřadit (A/B/akademie), Nabídnout k přestupu (p.listed → víc nabídek), Upravit v editoru (jméno, výška, noha).
- Atributy ve škále 1–20 (attr20), 15–17 zeleně, 18–20 zlatě, šipka ↑ = růst za 21 dní; radar + Silné/Slabé.
- Záložka Trénink: 6 týmových zaměření (TEAM_FOCUS) + intenzita (TRAIN_INT), individuální fokus IND_FOCUS, progres p.tp → +1 CA; p.ad = offsety atributů (cap 14). Trénink ovlivňuje zápas (prep att/def/drain), regeneraci, zranění, souhru.
- Záložka Mládež: U19–U14 po 15 hráčích, vlastní ligy 12 týmů / 22 kol (academyRounds podle kola A-týmu), nábor 12–15 U14 každou sezónu (WK šance 1,5 %, PA 90–99), mentor (max 3 svěřenci), posun o kategorii / B / A. U19 absolventi 20+: až 5 nejlepších do B/A, zbytek odchází.
- Automatický „talent z akademie" do A-týmu zrušen (zůstává jen doplnění na MIN_SQUAD).
- Testy: t22_ui.mjs W H, t22_modal.mjs WxH…, t22_eng.mjs, t17/sim.mjs (nově řádek ACAD).

## Kolo 15 (publikováno 1795541324-9e29)
- Nová záložka Editor (NAV 'editor', ikona Wrench, FILL_TABS). Režimy Hráči / Kluby a loga. Otevírá se i z karty hráče („Upravit v editoru“) přes EditorNav context (App: edSel).
- Hráči (kariéra, ukládá se v uložené hře): editorPlayer(g,pid,patch) – first/last, age, h, ft, pos, nat, ovr, pa (≥CA), value, wage, tr, wk, attrs{k:1–20 → p.ad offset vůči bázi}, look, photo, recalc. Přejmenování uloží p.avk (stabilní portrét). editorCreatePlayer(g,clubId,where,pos,id). findAnyPlayer pro jakýkoli klub.
- Vzhled: p.look {skin,hair,style(9 účesů),beard,beardC} → PlayerAvatar (avatarLook) i 3D lookOf (+ účesy mohawk/spiky, barva vousů). Fotka p.photo: upload → canvas 150×150 JPEG (≈9 KB) nebo URL; PlayerAvatar ji zobrazí (fallback na SVG). LOOK_IDX (syncLooks) pro kopie hráčů.
- Kluby (globální databáze, localStorage 'fotbalovy-manazer-cz-kluby', platí ve všech kariérách i na úvodní obrazovce): setClubEdit – name, nick, short(3), stadium, color, color2, crest{shape,pattern,emblem}, logo (canvas 128×128 WebP/PNG), tb/wb (u vlastního klubu mění g.budget, u AI omezují nabídky – clubCanAfford). resetClubEdit / resetAllClubEdits. Přepisy mutují CLUB_BY_ID (CLUB_ORIG drží originály).
- ClubBadge: vlastní logo jako <img>, clipPath id podle tvaru. Obrazovka na stadionu (drawScreen) kreslí erby/loga (crestImage + crestSvgString, test na „tainted“ canvas).
- Testy: t23_eng.mjs, t23_ui.mjs W H, t23_3d.mjs, t23_meas.mjs WxH…, t23_mob.mjs, t23_reset.mjs, scr-test.mjs (obrazovka stadionu).

## Kolo 16 (publikováno 1795543802-cd0f)
- YCATS = U21, U19…U14. YAGE = max věk (U21: 21), YNEXT U19→U21, ycatOfAge(20+)=U21, ymaxOf (U21 36, ostatní 26), ykeepOf (sezónní ořez U21 30), yAgeFor (U21 19–21), yAgeLabel. makeYouth prog do 0.96 pro 20+.
- Ligy: setupYouthLeague(g,c,ids) s pool (4 jména střelců na AI tým) a sc (střelci); youthScorers(g,c,n). aiYouthGoals. ensureU21 = migrace starých uložení (v ensureV8).
- Hosté z A/B v U21: A.guests (max 5), toggleU21Guest, youthLineup (hosté vždy hrají), po zápase +14–22 % zápasové kondice, −únava, p.gapps/ggoals, zpráva do Schránky, seznam se vyprázdní. nextYouthRound(g,'U21').
- academySeason: U19→U21, nad 21 let: max 3 dobří rovnou do B/A, ostatní p.ydec + zpráva youthDec {ids,names,status,due(+21 dní),done}; youthDecide(g,mid,pid|'all','A'|'B'|'release'); youthDecisionTick v processDay (po termínu odchod). signYouth/releaseYouth/youthDecMark. academyWages do wageBill (hráči A/B přeřazení do akademie si drží plat).
- Přesuny: promoteYouth i dolů (věkový limit), demoteToYouth(g,pid,cat) do 21 let, movePlayerTo do U21/U19. PlayerModal: rychlé tlačítka A/B/U21/U19 + výběr dalších kategorií, tlačítko „Zápas za U21“. Kádr: štítek „zápas U21“. Mládež: výchozí U21, lišta hostů, štítek „končí smlouva“, panel Výsledky kol / Střelci. Schránka: YouthDecView.
- Testy: t24_eng.mjs, t24_mksave.mjs (testkit/save-u21.json), t24_ui.mjs W H.

## Kolo 17 – +30 zemí (publikováno 1795603368-2f05)
- Nové soubory: gen/world/f_rus_isr_cyp_bul_svn_bih_kaz_aze.txt, g_irl_fin_isl_nir_geo_alb_arm.txt, h_kor_chn_aus_qat_uae_irn.txt, i_egy_mar_rsa_col_chi_uru_ecu_par_per.txt; jmenné pooly ISR CYP KAZ AZE ARM PER CHN QAT UAE IRN v names2.txt.
- Celkem 60 zemí, 165 soutěží, 2554 klubů, 522 hvězd. 1. ligy ověřeny webem (sezóna 2026/27 resp. 2026), nižší ligy z paměti (přibližně).
- Dvě úrovně: BIH (2. liga jen FBiH), KAZ, AZE, IRL, ARM, AUS (bez postupu), QAT, UAE, EGY, MAR, RSA, COL.
- Přístup UEFA: CYP=M, ostatní nové evropské L; RUS=X (zákaz) – v nabídce přesto pod Evropou (p27_world2: EURO_BANNED, regionOf).
- p27_world2.txt: COUNTRY_GROUPS = Evropa / Amerika / Asie a Oceánie / Afrika; štítek skupiny sm:w-28; národnost v profilu hráče a editoru přes countryName().
- Lite klubům přiřazena id: eu-sabah, eu-celje, eu-omonia, eu-pafos, eu-beersheva, eu-levski, eu-cska, eu-ararat, eu-kups, eu-borac, eu-kairat, eu-iberia, eu-egnatia.
- Opraveny duplicity hvězd: Hiroki Sakai odebrán z Urawy (je v Aucklandu); Piątek ponechán v Başakşehiru.
- Testy: t25_world.mjs (skupiny, Rusko 0 v pohárech), t25_ui.mjs W H (výběr zemí, profil, soutěže), t17/sim.mjs na nových klubech – OK, ~1,5 s/sezónu, save ~600–700 kB.
- mk-engine.sh exportuje navíc COUNTRY_GROUPS, countryName.
- Pozor: compile_world.mjs PŘIPISUJE do build/gamedata.js – samostatně jen přes assemble.sh.

## Kolo 18 – česká pyramida 6.–10. liga (publikováno 1795622744-6b87)
- Data: /home/claude/data/lower/{a_pha_stc,b_jhc_plk_kvk_ulk_lbk,c_hkk_pak_vys,d_jhm_olk_zlk_msk}.txt → cat do data/leagues_t6_10.txt (kompilátor čte jen ten).
  Formát skupiny: [úroveň|kraj/okres|písmeno|nadřazená liga|okresy]; řádek "!XX" = okres následujících klubů; zkratky S./T./K./F./C./O.; "|M" = Městský stadion, jinak "|vlastní hřiště", výchozí "Hřiště <obec>".
- 184 skupin / 2 341 klubů: 6. liga I.A 25 sk. (353), 7. I.B 40 (560), 8. OP/II. tř. Praha 78 (952), 9. III. tř. 33 (396), 10. IV. tř. 8 (80).
- compile.mjs: kontrola duplicit (přesný název, ne deacc – Hoštka/Hošťka jsou různé obce), varování podobných nicků, CZ_DIST, rezervní týmy hledají mateřský klub přednostně ve stejném kraji a přebírají jeho hřiště.
- SK Praga (Vysočany) je už v Pražském přeboru → nezdvojeno. FC Višňová (OP Příbram) ≠ TJ Višňová (KP Liberecký). FK Slavonín B → mateřský FC Slavonín.
- p28_czlower.txt: TIER_* tabulky do 10, CZ_KIDS/CZ_HOME/czDist, computeMovements (sestup do podřízených skupin podle okresu, doplnění z outPool a mimořádným postupem z podřízených, vyrovnání nejnižších skupin), tabulky v mv neenumerovatelné (neukládají se), kompaktní výsledky "2103" pro všechny nedetailní ligy (czRound/resAt), RR_CACHE 900, ensureV9 (migrace starých savů), GroupPicker (select po krajích pro >14 skupin), editor klubů max 300 položek.
- Testy: t27_ui.mjs W H (výběr 6.–10. ligy, kariéra Union Vršovice, migrace save-u21), t26_size.mjs (velikost savu: start ~0,77 MB, konec sezóny ~1,2 MB), t26_fin.mjs, t17/sim.mjs (velikosti skupin stabilní 5 sezón, ~1,1 s/sezóna).
- Známé: mládež u malých klubů je silnější než A-tým (starší chování akademie), mzdy amatérů pak rostou.

## Kolo 19 – atributy na škále 0–50 (publikováno 1795623436-0b15)
- Vnitřní hodnota atributu z playerAttrs zůstává 1–100 (dřív 1–99); zobrazení attr50 = round(raw/2), raw 1 → 0; editor attrRaw(n) = n*2 (min 1). Dřívější attr20 = raw/5 → přesně ×2,5, beze skoků, savy beze změny.
- p29_attr50.txt: ATTR_MAX/attr50/attrRaw (AFTER playerAttrs), ATTR_BANDS + attrBand/attrCls (42+ zlatá, 34+ zelená, 25+ modrá, 15+ šedá, <15 růžová), radar /50 s kruhy po 10, legenda v profilu „škála 0–50 25+ 34+ 42+“ (title s pásmy), tooltip u hodnot, editor 0–50 + hromadné −5/−1/+1/+5 pro všechny atributy.
- Kalibrace: spodní mez CA 30→20 (makePlayer, sezónní vývoj), TIER_MEAN 8/9/10 = 31/28,5/26,5 (+ TIER_SPREAD, compile TIER_BASE). Průměry atributů: evropská špička ~39 (top atributy ~45), 1. liga ~34 (top ~38), 2. liga ~27, 3.–4. ~23, KP ~19,5, I.A ~18, OP ~14,7, IV. tř. ~12,4.
- Engine (3D/2D, trénink AD_CAP 14 = +7 na nové škále) počítá s jemnější vnitřní hodnotou – výsledky zápasů se nemění.
- Testy: t28_attr.mjs (kalibrace), t29_ui.mjs W H (profil + editor 0–50, hromadné úpravy), t23_ui upraven na popisky (0–50).

## Kolo 20 – nižší české soutěže z fotbalunas.cz (sezóna 2026/27)
- Zdroj: tabulky soutěží fotbalunas.cz (soutez/ID -> tabulky/soutez/ID), seznam soutěží data/fu/ids.txt, týmy data/fu/teams.txt (#DORMANT = soutěž bez dat v aktuální sezóně).
- Převod: gen/fu_convert.mjs -> data/leagues_t3.txt, t4, t5 (nově i `název|stadion`), data/leagues_t6_10.txt. Staré soubory v data/bak_r19/.
- Čištění zkratek obcí (CLEAN), rozlišení stejnojmenných klubů (RENAME, např. Herálec (HB), Hustopeče nad Bečvou), ruční OP_PARENT (NB, PZ, CR).
- Neaktivní skupiny (13): Praha II. tř. D, STC I.B E, JHC I.B D, ÚLK I.A B a I.B C, HKK I.B C–H, OP Most, OL IV. tř. B. OP Nový Jičín: tabulka nešla načíst, kluby z rozpisu (krátké názvy).
- compile.mjs: cíle 3.–4. ligy podle skutečného počtu, rezervy nejdřív přesná shoda názvu, nové PARENT_OVERRIDE (vč. '-' = bez mateřského klubu), opravené kraje (Vysoké Mýto, Hořovice, Vykáň, Nový Jičín, Val. Meziříčí, FK Kozlovice, Bedřichov, Horní Ředice).
- p30_fu.txt: g.czData='fu-2026-27'; ensureV10 převádí starší uložené hry (neznámé kluby -> g.ghosts, vlastní soutěž hráče: náhrada na stejném místě rozpisu, ostatní soutěže 3.–10. ligy znovu z dat). Test: build/t30/mk_old.mjs (starý engine /tmp/old), t30/load.mjs, t30_ui.mjs.
- Výsledek: 170 soutěží, 2377 klubů, 6.–10. liga: 22/36/78/6/3 skupin.

## Kolo 21 – přeučování hráčů na nové pozice (p31_retrain.txt)
- 12 pozic znalosti: BR SO LO PO LWB PWB DZ SZ OZ LK PK ÚT; posKeyAt(role, y): LO/PO výš než y<64 = wingback.
- Úrovně: Přirozená ≥99.5, Výborná ≥80, Dobrá ≥60, Základní ≥35, Neznámá. Výchozí znalost dopočítaná (natKey ze sd/pos/ft, vsOf, PK_ADJ, věk, noha); ukládá se jen p.pk, p.np, p.vs, p.rt {to, since, wk, min}.
- Výkon: effRating(p, slot, key) -> knowFactor: ve stejné řadě max −8 %, mimo řadu dosavadní posFactor postih, učením mizí. Zápasové entry: klíč z role/sy, cache _kf. autoLineup bere v 1. průchodu i hráče se znalostí ≥ Dobrá.
- Tempo: rtWeekGain = 3.6 × všestrannost × věk × intenzita (vysoká ×0.78) × zaměření (taktika ×1.15) × kondice × zranění × mládež × úroveň. Zápas: rtMatchAmt = týdenní zisk × min/90 × 0.75 (soutěž) / 0.65 (B-tým, mládež) / 0.5 (příprava). B-tým staví přeučované hráče na cílovou pozici (rtPlace). Mimo cíl hráč na cizí pozici roste nejvýš do 59.
- Zprávy do Schránky při každé nové úrovni a při plném zvládnutí (pak se p.rt maže); víc než 2 události naráz = souhrn.
- UI: Trénink → záložka Přeučování pozic (A/B/Mládež), RetrainDialog (mapa pozic, odhad týdnů, tempo), detail hráče (mapa + Přeučit na), taktika (barevné štítky pozic, tlačítko v nápovědě), pauza zápasu (suitFor, tlačítko přeučit), editor (PosKnowEditor: přirozená pozice, všestrannost, 12 úrovní, aktivní přeučování, reset). Dialog nesmí být uvnitř .fm-card (backdrop-filter dělá containing block pro fixed).
- Testy: build/t31_eng.mjs, build/t31_ui.mjs (1280×720, 390×844).

## Kolo 22 – bez „Šance na výsledek“, automatické zpomalení na 1× (p32_autoslow)
- Přehled → karta Příští zápas: blok „Šance na výsledek“ (výhra/remíza/prohra + kurzy) odstraněn, zůstal jen řádek se stadionem (ikona Landmark). matchOdds() zůstává nepoužitá.
- Engine: resolveShot nastavuje extra.big = true pro střely mimo dálkové s xgP ≥ BIG_XG (0,3) → ~2,6 velkých šancí mimo branku na zápas.
- Detekce (před directorTick): SLOW_CATS (goly/sance/penalty/karty/zraneni), SLOW_DEFAULT {on:true, resume:false}, localStorage 'fm-autoslow-v1' (loadSlowCfg/saveSlowCfg).
  - isKeyEvent: gól, penalta, červená, tyč/břevno, ofsajd vždy; zákrok brankáře jen u střel ne z dálky (nebo velká šance / penalta); střela mimo jen big/pen; žlutá a zranění jen u našeho týmu nebo u top-3 hráčů týmu podle ovr.
  - keyMoment(m, evts, cats) → {cat, kind, label, pre, text, ev, side}; pre = popisek bez prozrazení výsledku („Šance · X“, „Penalta · X“, „Klíčový moment“), label se odhalí, až titulek přenosu dojde k události (hud.caption.id ≥ ev) nebo po konci akce.
  - autoSlowCheck(st, m, evts, ctl, tk, jump) se volá v directorTick těsně před directorStart nové fáze → ctl.speed = 1 už od prvního kroku fáze (plynulý přechod, nic se neseká). Skok (okamžitý výsledek) nebo vypnutá funkce = nic. Další fáze bez momentu → onKeyEnd (buď „Akce skončila“, nebo auto návrat a ctl.speed = prev).
- MatchPitch2D/3D mají prop slow (v ctlRef). App drží slowCfg + autoSlow {prev, fid, label, pre, ev, ended}; MatchScreen: autoRef/cfgRef pro smyčku rAF, pickSpeed ruší auto stav, efekty vrací rychlost po konci zápasu (po dohrání), při změně zápasu a při vypnutí funkce.
- UI: amber řádek [data-autoslow=active|ended] pod rychlostmi („Zpomaleno na 1× · …“ / „Akce skončila · …“, tlačítko „Zpět na N×“, X = „Zůstat na 1×“), u rychlostí badge „A“ a orámované původní zrychlení; v rozbalovací části přepínač „Auto 1× u klíčových momentů“ + SlidersHorizontal → kategorie a „Po dohrání akce vrátit zrychlení“.
- Testy: build/t32_eng.mjs (frekvence a filtry), build/t32_ui.mjs W H (desktop 1280×720 i mobil 390×844, 2D i 3D, pauza, reload). Regrese prošly všechny.

## Kolo 23 – kariéra trenéra, dětské kategorie a nábor, skautská zadání (p33_career, p34_career_ui)
- Pozor: p33_career.txt a p34_career_ui.txt jsou teď zdroj pravdy (generátory v /tmp/p33 byly jen pro první verzi; další úpravy šly přímo do .txt).
- Kariéra: clubPrestige(g,id) 0–100 (síla + log pokladny), g.manager.rep / wage / clubs[{id,from,to}] / offered / lastOffer / repLog; repInfo() úrovně Místní…Světová.
  - repAdd: kladné změny × (0,55 + prestiž·0,35), nad prestiží klubu tlumené, strop prestiž + 32. Během sezóny (body vs. očekávání ×0,08, každá 4 kola ±0,4/0,6), po sezóně seasonRepDelta (cíl, titul, postup/sestup, průměrná známka, poháry).
  - Nabídky: jobOfferTick v processDay (od 45 % sezóny, max 1 čekající, 28 dní odstup, podle formy), po sezóně careerSeasonEnd 0–2 nabídky. Kandidáti: prestiž ≥ naše + 4 a ≤ rep + 10; zahraničí od rep 38. Zpráva typu 'kariera' s m.job {clubId, lg, pr, wage, cur, cash, tb, wb, exp, years, status, expDate, now}.
  - respondJob: během sezóny → g.jobMove (přesun v careerSeasonEnd po hodnocení sezóny; fireManager tě do té doby nepropustí), po sezóně → performJobMove ihned (fixturesFromRes, g.round = počet kol nové ligy). performJobMove: vrácení hostování, aiTactics starého klubu, materializeClub, B-tým, finance (pokladna = CLUB_BY_ID.budget), nová akademie (initAcademy), rozpočty, očekávání, trh.
  - computeExpect(g, cid = g.clubId).
- Děti: YCATS + U13/U11/U9 (KID_CATS, KPOS 12 hráčů, kidProg(age) 0,2→0,38 podílu PA, kidCap pro růst CA, CA dětí může být < 20). Ligy dětí jednokolové (11 kol). Tréninkové plány kategorií YPLANS (academy.plan[c]) – v trainPlayer opts.plan. Přírůstek: každou sezónu 4–6 sedmiletých do U9, příjem do U14 snížený o postoupivší z U13.
  - Nábor: recruitInfo/recruitPreview/runRecruit/signRecruits, 1× za sezónu do 31. 10., pool v academy.recruit (nevyřízený pool v létě odchází).
  - Turnaje: academy.tours (YT_PLAN 5 turnajů, 8 týmů, 2 skupiny + SF + o 3. místo + finále), hrají se v processDay (youthTourTick → zpráva + stop), v kalendáři typ 'yt'. Zápasy našeho týmu mají f.ev / x.ev (mkYouthEv) → YouthMatchViewer (SVG hřiště, 1×/3×/10×).
- Skauting: g.scouting {staff[{id,name,q}], extra 0–2 (plat scoutWage týdně), tasks[], reports[]}. createScoutTask (goal mladez/zaklad/rotace/vlastni, pos, věk, minCa, minPa, maxPrice, maxWage, src vse/domaci/zahranici/volni/host, country, nat, weeks 2/4/8/0), scoutTick denně (report každých 6–10 dní podle kvality), scoutFind → scoutFromClubs (skuteční hráči materializovaných klubů, hostování) / scoutGenerate ('dom' nematerializované domácí kluby, 'abroad', 'free'). Report: est (rozsahy atributů 0–50, CA, PA), rec (Nekupovat/Zvážit/Koupit), platnost 75 dní. buyScouted(g, rid, 'A'|'Y'): A přes buyPlayer (hostování: p.loan {from, season, w}), Y do akademie. Hostování se vrací v startNewSeason (returnLoans), nejde prodat ani přeřadit do akademie.
- UI: Schránka – filtr Kariéra, JobOfferView (potvrzení), ScoutReportView; Klub a finance – reputace v ManagerCard, historie s klubem; Mládež – záložky U13/U11/U9 (štítek Děti), plán tréninku, tlačítko Nábor dětí → RecruitDialog, záložka Turnaje, ikona přehrání zápasu; Přestupy – přepínač Přestupový trh / Skauting (ScoutingPanel); Kalendář – dětské turnaje.
- addMsg: při přeplnění (80) mizí nejdřív vyřízené zprávy, čekající rozhodnutí zůstávají.
- Testy: build/t33_eng.mjs <klub> <sezóny>, t33_career.mjs, t33_mksave.mjs + t33_ui.mjs W H, t33_endsave.mjs + t33_end_ui.mjs. Regrese prošly.

## Kolo 24 (rozpracováno) – skutečné kluby a soupisky 5.–10. ligy
- fotbal.cz WebFetch odmítá (client_error), veřejné soupisky klubů nemá (jen sestavy zápasů). fotbalunas.cz má soupisky (jméno, někdy věk, pozice) na /klub/ID, ale WebFetch jen pro URL z vyhledávání → nelze hromadně. Síť v Bash vypnutá, device_bash bez složek a sítě.
- Uživatel zvolil: skript na jeho Macu. out/fotbalunas_soupisky.py (bez závislostí, Python 3.9+): 172 soutěží z data/fu/ids.txt (bez CZE), /tabulky/soutez/ID → týmy (/tym/ID nebo /klub/ID), /tym/ID → /klub/ID, /klub/ID → soupisky po sezónách a týmech (A = bez podnadpisu, B = nadpis „… B“). Mezipaměť fotbalunas_cache/, robots.txt, pauza 0,8 s, hráči < 18 let se neukládají. Výstup fotbalunas_soupisky_2026-27.json {competitions[{fu,kraj,okres,code,title,teams[{tym,klub,name}],standings}], clubs{id:{name,rosters[{season,team,players[{n,name,age,pos,id}]}]}}, teams{}, stats}.
- Další krok po doručení JSON: přestavět leagues_t5 + leagues_t6_10 podle tabulek, napojit soupisky na kluby (B-týmy podle nadpisu), chybějící věk/pozice dopočítat, kluby bez soupisky generovat; historie hráčů se nestahuje.

## Kolo 25 – import fotbal.cz (fm_ceske_ligy.json, podzim 2026/27) – lokálně na Macu
- Zdroj: data/import/fm_ceske_ligy.json (17 soutěží, 180 klubů, 235 týmů, 6 859 hráčů; věk a pozice jsou u nových hráčů herní odhad). Pokrytí: 1.–3. liga celostátně + Liberecký kraj 5.–9. liga (4. liga a ostatní kraje v souboru nejsou).
- Skript: tools/import_facr.py (opakovatelný; blok mezi /* FACR-IMPORT START */ a /* FACR-IMPORT END */ hned za KNOWN_PLAYERS). Záloha před importem: data/fotbalovy-manazer.pred-importem.jsx.
  - REAL_SQUADS pro všech 235 týmů; hráči z dřívějších ručních dat si drží věk/národnost/pozici/bonus (párování celé jméno, pak příjmení – opraví domyšlená křestní jména), noví: jméno otočené „Jméno Příjmení“, bonus podle podílu startů, gólů a kapitánství; max 32 hráčů.
  - Nové skupiny 9. ligy: L9CL (15), L9LBJ (8), L9LBS (10), L9SM (10), 43 nových klubů ve FACR_CLUB_ROWS (CLUB_LIST čte CLUB_ROWS + FACR_CLUB_ROWS), B/C týmy v RESERVE_PARENT.
  - hejnice-1945-b přejmenován na „FK Hejnice“ (A-tým v OP Liberec), CZ_DATA_VER = 'facr-2026-27' (staré savy projdou ensureV10).
- realSquad: spodní mez CA 30 → 20 (amatérské soutěže měly všechny hráče na 30).
- Testy: ./tests/build-engine.sh && node tests/facr.mjs <klub> <sezóny> (tatobity 3 sezóny, slavia-praha 2 sezóny – 0 chyb, velikosti skupin stabilní).
- FACR_STATS (klub -> "zápasy týmu;jméno|zápasy|základ|góly|ŽK|ČK|kapitán|dres") -> facrStatsOf(name, clubId) -> panel „Skutečnost · podzim 2026/27“ v PlayerModal (data-facr). Ve hře se tyto statistiky nepočítají, jen zobrazují.
- Zdroj nově data/import/sila.json (= fm_ceske_ligy.json + standing + strength). FACR_BASE: síla klubu podle pořadí v podzimní tabulce – z-skóre strength uvnitř soutěže × (rozpětí úrovně / 4,5) kolem dosavadního průměru soutěže; u 1./2./3. ligy mix s dosavadní silou (50/40/30 %), níž 20 %, nové kluby 100 %. Strength ze souboru má vlastní stupnici 29–91, proto se bere jen pořadí. Platí pro nové kariéry.
- FACR_TABLE (klub -> "pořadí|z|v|r|p|vstřelené|obdržené|body|forma|týmů") -> řádek „Podzim 2026/27“ s formou v ClubModal (data-facr-table).
- Kontakty klubů (adresa, telefon, web) uživatel nechce používat.
- Známé: u cizinců s 3+ slovy se jméno občas otočí špatně (např. „Naphthalene Frank Appiah“).

## Kolo 26 – MOL Cup (český pohár)
- Engine (blok „MOL CUP“ před extraItems): MOL_ROUNDS PK/R1/R2/R3/R16/QF/SF/F, sloty po ligovém kole 1/3/6/9/12/19/24/29 (přepočet na roundsOf, max R−1). Jen pro userNation = CZE.
- Účast: 1.–5. liga bez B-týmů. Vstup: předkolo 3.–4. liga + nejlepší klub každého KP (náš klub z KP vždy), 1. kolo 2. liga, 2. kolo 1. liga, 3. kolo čeští účastníci evropských pohárů (g.cups.czech, jinak top 4). Cíle W2 = 32 − evropské, W1 = 2·W2 − 1. liga, W0 = 2·W1 − 2. liga; předkolo oříznuté na 2·W0 (~163 klubů).
- Los drawMol: volný los nejvýš postaveným, v prvních 3 kolech regionálně (Čechy/Morava), nižší soutěž hraje doma, finále neutrálně. AI zápasy molSim (síla, domácí výhoda, penalty). molTick volá cupsTick (force při konci sezóny).
- Náš zápas: g.mol.user.queue -> extraItems src 'mol' -> euroFixture/advanceEuro -> advanceMolMatch (prémie MOL_PRIZE, finalista MOL_FINALIST, vstupné podle rozdílu soutěží, důvěra vedení: překvapení +, ostuda −). Finance s euro: true (počítá se do pohárových příjmů).
- Vítěz: g.molWinner, g.molChamps; setupEuro (CZE, ne první sezóna) -> molAccessRoutes: vítěz bere EL:PO, pokud nemá z ligy 1./2. místo; ligové pořadí se posune (3. EL:Q2, 4. KL:Q2). g.molHist = naše výsledky (molSeasonEnd v endSeason).
- Staré savy: ensureMol v ensureV8 (g.molV), mimo konec sezóny založí pohár.
- UI: Soutěže -> přepínač „MOL Cup“ (tab 'molcup', MolScreen: kola, zápasy, volné losy, naše cesta, prémie, vítězové), kalendář (ikona Trophy), karta zápasu EXTRA_META.mol, přístupový klíč v Evropských pohárech doplněn.
- Testy: node tests/mol.mjs <klub> <sezóny> (slavia, sparta, divize turnov, KP jivan-bela/semily, tatobity mimo pohár) – 0 chyb.

## Kolo 27 – jednotný vizuální systém (GLOBAL_CSS)
- Tokeny na .fm-root: --page #0a0d13, --surf #10151e, --surf-2/3, --line / --line-2 (1px hranice), --r-xs 3 / --r-sm 4 / --r-md 6 / --r-lg 8 px, --lift (karty), --pop (modály, plovoucí prvky). Akcent dál z barev klubu (--c1, --acc).
- Plochy jsou matné: žádný backdrop-blur (jen 3px u pozadí modálů), žádné barevné záře pod tlačítky. Decentní přechody v barvách klubu ZŮSTÁVAJÍ (přání uživatele): pozadí .fm-bg, boční panel .fm-side, hero karta .fm-card-hero, linka pod horní lištou.
- Mapování Tailwindu přes CSS: rounded-sm→3px, rounded/rounded-md→4px, rounded-lg→6px, rounded-xl/2xl/3xl→8px; font-black/extrabold→700; text-[8px]/[9px]→10px; tracking-wider/widest→.06em; shadow-lg/xl/2xl→--pop.
- Tlačítka: btnBase (min. výška 38px, rounded-lg, text-sm, 600, 150ms) → btnPrimary / btnGhost / btnDanger.
- Stavy prohlížeče: ::selection, caret a accent-color v barvě klubu, :focus-visible 2px outline (kde chybí ring), tenké posuvníky.
- Písmo: Barlow (UI) + Barlow Condensed (.fm-display: nadpisy, čísla). Bez štítků nad nadpisy (úvodní obrazovka, hlavička profilu hráče).

## Kolo 28 – měna a uložená hra v souboru
- Měna: CURRENCIES {CZK 1, EUR 24,4, USD 21,6}, modulová proměnná CUR + localStorage 'fm-currency-v1' (setCurrency). fmtMoney/fmtFull přepočítávají jen zobrazení, engine dál počítá v Kč. Editor (hodnota, plat, rozpočty) přepočítává vstup přes scale × curRate(). App: stav currency, key={currency} na obsahu (překreslení). Texty zpráv ve schránce zůstávají v měně vzniku.
- Uložení: localStorage 'fotbalovy-manazer-cz' ({game, match}), jedna pozice. Nově exportSave (soubor JSON {format:'fotbalovy-manazer-save', v:1, saved, club, season, data:{game,match}}) a parseSaveFile (bere i holé {game,match}). App.loadSaveData = společné načtení (migrace v2, ensureV5) pro start i import; import nad rozehranou hrou chce potvrzení.
- UI: SettingsModal (Měna, Uložená hra: Uložit do souboru / Načíst ze souboru), otevírá se ikonou ozubeného kola v patičce postranního panelu a tlačítkem „Nastavení, měna a záloha hry“ v Klub a finance (mobil). Úvodní obrazovka: „Načíst uloženou hru ze souboru“.

## Kolo 29 – smlouvy, AI přestupy, přestupy podle výkonu, hráči se ozývají
- Smlouvy jen u profesionálních klubů: proClub(g,id) = liga úrovně ≤ PRO_MAX_TIER (3). Níž amatéři bez smlouvy (ensureContracts maže p.ce/rc/pre/cneg), v profilu „amatér (registrace)“. g.ctV = 2.
- Engine (blok „SMLOUVY HRÁČŮ A PŘESTUPY MEZI AI KLUBY“): p.ce/p.rc/p.pre/p.cneg, g.freeAgents; contractK (končící smlouva = nižší cena), wageDemand/demandHint, negotiateContract (přijetí ≥ 97 % požadavku, protinávrh, pod 80 % nebo 3. pokus = urážka a měsíc blok; vrací warn → act stav uloží), releasePlayer (½ zbývajících platů), preContractTick (od 1. 1.), contractReminder (1. 12., 7. 1.), contractsSeasonEnd (začátek startNewSeason), klauzule v maybeOffer.
- AI přestupy každé pondělí v okně (aiTransferTick → transferNews; běží i při rychlém přeskočení dnů): aiNeed (slabé místo), kupci z materializovaných klubů, volní hráči, hvězdy do zahraničí. perfMoves: perfScore (góly, známky, věk) ≥ 1,2 → klub o 1 (od 5. ligy i 2) úrovně výš, v amatérských soutěžích ze stejného kraje; v zimě průběžně, v létě souhrn „Letní přestupy: kdo se ukázal, jde výš“ (před vynulováním statistik). Mladí po přestupu +1–2 CA. Nabídky na naše hráče vážené výkonem a i od nematerializovaných klubů výš v kraji; text zmíní „Skauti si ho všimli…“.
- Hráči se ozývají (blok „HRÁČI SE OZÝVAJÍ“): moodReasons (důvody nálady: minuty, forma týmu, výkon, zranění, listina, sliby, smlouva, plat, větší klub, stesk), playerTalkTick (pondělí; ≥ 10 dní mezi rozhovory, 42 dní na hráče; minutes/bigger/wage/home + pochvala), respondTalk, promiseTick (po kole: slib minut = 2 starty ve 4 kolech), wagePromiseCheck (začátek sezóny). Stará jednoduchá stížnost „je nespokojený“ nahrazena.
- UI: Přestupy → Smlouvy (ContractsPanel, ContractDialog: roky, klauzule, plat s nápovědou agenta, Uvolnit) jen u pro klubů; profil hráče: ukazatel morálky + důvody (data-mood); kádr: lišta morálky + důvody v tooltipu; schránka: TalkView (data-talk), štítek „Odpověz“.
- Testy: node tests/transfers.mjs <klub> <sezóny> (hraje zápasy uživatele; slavia 2 sezóny, tatobity) – 0 chyb; ~15 přestupových zpráv a ~13 rozhovorů za sezónu bez rotace sestavy.

## Kolo 30 – vyjednávání přestupů
- Nákup už není okamžitý: makeBid (nabídka klubu; volný hráč rovnou na podmínky) → bidTick denně v processDay: klub do 1–3 dnů přijme (≥ požadovaná cena askingPrice, opory klubu +20 %), pošle protinávrh (≥ 78 %, max 3 kola) nebo odmítne → answerBid (accept / raise / withdraw) → negotiateTerms s hráčem (termsDemand: dražší, když jde do slabšího klubu nebo by nebyl v top 18; hráč ze silnějšího klubu může odmítnout úplně; 3 pokusy) → buyPlayer(g, entryId, {price, wage, years}). g.bids (posledních 12 uzavřených), BID_OPEN. Jednání padá, když hráč přestoupí jinam nebo se zavře okno; refreshMarket nemaže rozjednané hráče. Skauting (buyScouted 'A') jde taky přes nabídku.
- Prodej: tlačítko „Na listinu“ → ListDialog s požadovanou cenou (setListing, p.ask). maybeOffer(g, force, pid): cílené nabídky na hráče z listiny (denně ~9 % podle ceny vůči hodnotě), částka kolem p.ask; přímý prodej z UI zrušen (sellPlayer dál pro přijetí nabídky a klauzule).
- UI: BidDialog, TermsDialog, ListDialog, NegotiationsSection (Rozjednané přestupy), MoneySlider; tlačítka na trhu „Nabídka“ / „Jednat“ / „Jedná se“.
- Testy: node tests/bids.mjs (odmítnutí, plná cena → podpis, volný hráč, nabídka na hráče z listiny) – 0 chyb. tests/build-engine.sh nově sestavuje z kořene (.engine-src.jsx), protože hra importuje src/match/.

## Kolo 31 – sledované soutěže a hledání hráčů
- g.watch (max WATCH_MAX = 8): watchLeague(g, lid, on) načte soupisky; isTracked = isDetailed || sledovaná. Sledované soupisky přežijí přechod sezóny (startNewSeason maže jen nesledované, materializeActive bere isTracked).
- quickStats(g, cid, gf, ga): u sledovaných lig ve zjednodušené simulaci (quickSim) zápasy, góly, asistence, ŽK a známky (rs/rn) podle pozic a CA → topScorers funguje.
- Soutěže → Nejlepší střelci: tlačítko „Sledovat soutěž“ / „Nesledovat“ (data-watch).
- Přestupy → „Hledat hráče“ (PlayerSearchPanel, data-search): searchPool = všechny načtené soupisky mimo náš klub + volní hráči; filtry jméno/klub, pozice, odkud, věk do, CA od; řazení CA/góly/známka/věk/hodnota; „Nabídka“ → marketEntryFor (položka na trhu, cena hodnota × contractK × 1,25 / 1,5 výš / ½ amatéři) → BidDialog; volný hráč → rovnou TermsDialog.
- Test: node tests/search.mjs – 0 chyb.
- Doplněno: hledání má výběr země a soutěže; u nenačtené soutěže banner „Načíst hráče soutěže“ (loadLeagueSquads – jen soupisky, bez statistik, po sezóně zmizí, pokud se soutěž nesleduje); leagueLoaded ukazuje načteno X/Y v nabídce soutěží.
- Pozor na porty: úložiště prohlížeče je pro každý port zvlášť. Hlavní hra běží na localhost:5173 (konfigurace „fotbal“); testovací servery 5180/5181 mají vlastní (prázdné) uložení.
- Kolo 31b – hledání nad VŠEMI hráči: RNG je přepínatelný (let RNG; withSeed(seed, fn) s mulberry32; uid() taky přes RNG). SHADOW = stínová databáze soupisek všech nenačtených klubů jen v paměti (shadowSquad: materializeClub na Object.create(g) se semínkem strHash(`sh:${cid}:${season}`) → po každém spuštění stejní hráči; značka p._shd, NE p.sh – to je zápasová kondice). buildShadow po dávkách 120 klubů přes setTimeout (~0,8 s v prohlížeči, ~111 tis. hráčů), searchPool je zahrnuje. marketEntryFor u stínového hráče zavolá adoptShadow (zapíše klub do g.players beze změny hráčů). Banner „Načíst hráče soutěže“ zrušen (loadLeagueSquads zůstává v enginu). Statistiky mají jen detailní a sledované soutěže.

## Kolo 32 – audit detailů a návrh nového vizuálu
- Opraveno v GLOBAL_CSS (blok „Formulářové prvky“): všechny <select> s vlastní šipkou (padding-right 2rem, chevron SVG, pozadí --surf-2, hover/focus v barvě klubu), vlastní checkboxy, range posuvníky, skryté spinnery number inputů, color-scheme: dark, tmavé <option>, placeholder. Trénink: sloupec jména w-56, minWidth tabulky 1120.
- Audit (12/20) a tři směry vizuálu (A Stadionní tabule – doporučeno, B Taktická tabule, C Klubový zpravodaj) v artifactu https://claude.ai/artifact/Up8p4XDfCF2DhSWNcKNMRd. Čeká na výběr uživatele: kontrast vedlejšího textu (203× slate-500 = 3,8:1), 12 barevných odstínů → 5 významových, 250 tlačítek → 4 varianty × 2 velikosti, 9 stylů polí, 83× text 10–11 px, 132 nativních title tooltipů, 4 velikosti ikon, znaky → a ★ místo ikon.
- Kolo 32b (uživatel chce zatím současný vzhled + barvy klubu, méně textu): komponenta InfoNote (tlačítko „i Jak to funguje“, bublina position:fixed, zavírá klik mimo/Esc/scroll; data-infopop) a SectionTitle prop `info` (ikonka u nadpisu). 32 dlouhých vysvětlujících odstavců (text-xs/sm šedé, ≥ 50 znaků) převedeno na InfoNote. Kontrast: .text-slate-500 → #8a94a6 (≈ 5,5:1), text 10 px → 11 px.

## Kolo 33 – propracované vyjednávání přestupů a osobní grafický balíček
- Vyjednávání (blok „VYJEDNÁVÁNÍ PŘESTUPŮ“): playerInterest(g, p, fromId) → lvl 0–3 (Nemá zájem / Váhá / Zajímá ho / Velký zájem) z úrovně soutěže, zahraničí→nižší soutěž, síly vůči týmu, role v kádru, u amatérů kraj/okres, věrnosti, nespokojenosti, reputace; persuadePlayer jednou za sezónu (g.persuaded). Lvl 0 = nabídku nejde poslat. askingPrice: top 3 ×1,35, top 6 ×1,15, rival ze stejné ligy ×1,2, posledních 5 dní okna ×0,9; sellerRefusal (úzký kádr, hvězda ligovému rivalovi). Profi kluby: splátky (½ teď, ½ v příští sezóně přes g.installments/payInstallments), % z dalšího prodeje (p.sellOn, odečte se v sellPlayer). enterTerms: lhůta 5 dní (b.termsDue), 30 % konkurenční klub (b.rival). negotiateTerms(opts: role zaklad/rotace/nahr, bonus 0–12 týdnů): slib základu = p.prom minutes na 6 kol, podpisový bonus a odměna agentovi (profi: max(2× plat, 5 % částky)).
- UI: InterestBadge v tabulce trhu i hledání (lvl 0 = tlačítko zakázané), InterestPanel s důvody a „Zkusit ho přesvědčit“, BidDialog (klub chce zhruba, splátky, % z prodeje, zaplatíme teď), TermsDialog (role, délka, bonus, plat, náklady, konkurence, lhůta).
- Grafický balíček (jen osobní, hra sama žádná loga neobsahuje): PACK v IndexedDB 'fm-pack' (packLoad/packSave/setPack), comps {LM, EL, KL, MOL: logo, name, c1, c2}, clubs {id: logo}, players {packKey(jméno): foto}. applyPack doplní CLUB_BY_ID.logo (jen kde není vlastní) a přejmenuje EURO_COMPS. Barvy soutěže přebarví hru (App style) na obrazovce zápasu té soutěže (compKeyOf(euroLabel)), na MOL Cupu a v Evropských pohárech; logo u hlavičky soutěže a v zápase. PlayerAvatar bere packPhoto(name). Editor → záložka „Grafický balíček“ (PackEditor: soutěže, hromadná loga podle názvu souboru = klub, hromadné fotky podle jména hráče, export/import JSON, smazání).
- Testy: node tests/negotiation.mjs, tests/bids.mjs – 0 chyb; balíček ověřen v prohlížeči (logo, perzistence po obnovení, přebarvení MOL Cupu, smazání).
- Vesnické hřiště (okresní soutěže) zadáno relaci 3D přenosu (src/match/), čeká na její pokračování.

## Kolo 34 – grafika soutěží a lig, vestavěné motivy, neoficiální a Wikimedia balíček
- PACK.leagues {lid: logo, bg, c1, c2} vedle comps; mergePack (načtení dalšího balíčku se přidá, nepřepisuje). eventBrand (Domů: banner příštího zápasu v NextMatchCard, data-brand) a matchBrand (barvy celé hry během zápasu + logo v hlavičce zápasu); přátelské zápasy bez motivu.
- BUILTIN_THEMES: vlastní barvy a SVG vzory bez log (LM oblouky modrá→fialová, EL oranžové šipky na černé, KL zelené vlny, MOL, L1 limetková/modrá, ENG1 purpurová/fialová, ESP1, GER1, ITA1, FRA1, POR1, NED1). withBuiltin: balíček má přednost.
- PackEditor: „Neoficiální grafický balíček“, pozadí u soutěží, sekce Ligy (výběr ligy, logo, pozadí, barvy).
- Osobní neoficiální balíček z obrázků uživatele: data/pack/neoficialni-balicek-osobni.json (LM, EL, KL, Chance Liga, Premier League; loga zatím výřezy – uživatel pošle loga zvlášť). V .gitignore, nesmí se distribuovat se hrou.
- tools/wikimedia_pack.mjs: hromadné SPARQL po zemích (COUNTRY_Q), hráči po 30 klubech, licence z Commons, šetrné k limitům (retry-after). Výstup data/pack/fm-wikimedia-balicek.json (+ credits). Běh: ~2 256 klubů, 365 log, 858 fotek.
- Kolo 34b: BrandLogo (logoMode raw / white = CSS brightness(0) invert(1) / plate = bílý štítek) na všech místech s logem soutěže či ligy + volba v PackEditoru. Osobní balíček aktualizován logy od uživatele: LM (white), EL (raw), KL (plate), MOL (raw); ligy L1 (plate), ENG1 (white), GER1, ESP1, FRA1 (plate). Bundesliga/LaLiga/Ligue 1 mají pozadí a barvy z BUILTIN_THEMES.
- Wikimedia běh: kluby, hráči i licence hotové v data/pack/cache.json (365 log, 858 fotek, 1 222 licencí); stahování obrázků nedoběhlo (chyba `done` opravená na `let done`, uživatel další běh přerušil). Pokračovat: node tools/wikimedia_pack.mjs (naváže z mezipaměti).
- Kolo 34c: Wikimedia balíček hotový – data/pack/fm-wikimedia-balicek.json (365 log klubů, 857 fotek hráčů, 1 222 záznamů autor/licence), obrázky zmenšené přes sips (fotky 120 px JPEG, loga 128 px PNG) z 49,5 MB na 14 MB. Načten a sloučen s osobním balíčkem ve hře (IndexedDB), vydrží obnovení stránky; ověřeno: loga v tabulce Chance Ligy, fotka v profilu hráče. Fotky z Commons jsou často akční záběry, ne portréty.

## Kolo 35 – mládež podle úrovně klubu + skrytý zájem hráčů (2026-12-01)
- Mládež: `A.cats` = aktivní družstva podle úrovně (`youthCatsFor`): 1.–2. liga U19,U17,U16,U15,U14,U13,U11,U9; ČFL 6; divize/KP 4; I.A–OP 2–3 (podle hashe klubu); III.–IV. tř. 1–2. U18 a U21 zrušeny (roli U21 přebírá B-tým).
- Síla: potenciál = síla A-týmu − `youthOff(tier)` (profi 8, ČFL 5, amatéři 1) ± 8; zázračné dítě častěji v profi akademiích (`youthWkF`). Soupeři `youthOppStr` podle své síly a věkového rozpětí kategorie.
- Pomocné: `ycats`, `ycatFor`, `yMinAge`, `yTopAge`, `ysize`; sezóna: stárnutí do aktivních kategorií, doplnění družstev, u amatérů absolventi rovnou do A-týmu. `openYouthCat` = založení družstva (do konce října, 1×/sezónu, max dle úrovně).
- Migrace `ensureYouthV2`: přeškálování síly staré akademie, přerozdělení do aktivních kategorií, zpráva „Změna v mládeži klubu“.
- Zájem hráče: `seenInterest` – u hráčů klubů a zahraničí „Nezjištěno“; zjistí skaut (`watchPlayer`, zadání goal 'hrac', 6–21 dní podle vzdálenosti a kvality skauta; zpráva se zájmem, náladou, povahou, odhadem PA a platu), rozhovor, nebo agent po nabídce naslepo (`b.blind`). Platnost 120 dní (`INTEREST_TTL`).
- Testy: tests/youth.mjs, tests/scout.mjs.

## Kolo 36 – vzhled „kariéra“, sociální síť, zprávy, Václav Šámal (2026-12-01)
- Vzhled: tmavě modrofialový podklad (--page #0b1020, --surf #151a35), klubový přechod zůstává (.fm-bg, .fm-card-hero se šikmým pruhem), nadpisy .fm-display kurzívou velkými písmeny, šikmá primární tlačítka a POKRAČOVAT, nová třída .fm-tabs (záložky s podtržením), .fm-tile (dlaždice), .fm-feature (karta zprávy). Návrh: https://claude.ai/artifact/XuGybQ7k3qedersX7D2Bim
- Domů: CareerCard (trenér, pověst, klub, soutěž, forma) + NextMatchCard, HomeTiles (Schránka, Kádr, Přestupy, Mládež, Zprávy, Sítě), pod tím tabulka, sestava a SocialMiniCard. 'prehled' už není ve FILL_TABS (stránka se posouvá).
- Karta hráče: PlayerRadar nahoře (velké CA, pět os s barevnými pruhy podle CA hráče) + AttrMini pod každým atributem.
- Sociální síť „Kopačák“ (g.social {posts, mood, tags, hist}): socialMatch (liga), socialTransfer (příchod/odchod), socialPress, socialInjury (≥14 dní). Nálada: fanK = 0.85–1.15 násobí vstupné, (mood−55)·0.02 do důvěry vedení, chvála/kritika ±2/−3 morálky hráče. Dosah podle úrovně (socReach). Záložka 'site'.
- Zprávy (záložka 'zpravy'): Liga (lídr, střelec, G+A, my, ligové zprávy), Klub (schránka), Přestupy (g.tnews z aiMovePlayer), Svět (L1, ENG1, ESP1, GER1, ITA1, FRA1).
- Hráči doplnění později: ADDED_PLAYERS + ensureAddedPlayers (jednou do rozehrané hry). KNOWN_PLAYERS může mít 4. prvek {np, pk}. Nová vlastnost 'rychly' (Rychlík: pac +10, sta +2). Václav Šámal → Hodkovice nad Mohelkou (PK, LK 100 %, pravák, 183 cm).
- Testy: tests/social.mjs. bids.mjs je občas náhodně neúspěšný (nabídka na listinu nepřijde do 25 dní).

## Kolo 37 – sjednocený vzhled, horní menu, spodní ovládací panel (2026-12-01)
- Audit tlačítek (Babel parser, 268 tlačítek): 77 přes btnPrimary/btnGhost/btnDanger, 42 plných ad-hoc barev, 24 tónovaných, 14 obrysových, 10 jemných, 39 záložek/přepínačů, 29 ikon, 28 ostatních. Sjednoceno globálním CSS (bez přepisu 200 míst): tlačítka s px-* mají šikmý tvar a kondenzované písmo velkými písmeny; emerald/sky/violet výplně → barva klubu (amber = upozornění, rose = nebezpečí zůstávají); tónované s ring-1 → tón barvy klubu; neutrální → jednotné sekundární. Výjimky: .text-left (řádky seznamů), role=tab, .fm-sec, .fm-tile, .fm-iconb.
- Ostré hrany všude: --r-* = 0 a rounded-* (kromě rounded-full) → 0.
- Navigace: boční menu zrušeno. Nahoře SectionNav (klub + sekce Přehled, Zprávy, Tým, Soutěže, Trh, Klub; pod tím podstránky .fm-subtabs). Zprávy = Pošta (schránka, filtry Vedení / Hráči a kabina / Přestupy / Skauting …), Novinky (bez duplicit se schránkou), Fanoušci (sociální síť). Tým = Soupiska, Sestava a taktika, Trénink, A-tým a rezerva, Mládež. Soutěže = Tabulky a rozpis, MOL Cup, Evropa, Program. CompSwitch odstraněn.
- Spodní panel (.fm-dock, komponenta TopBar): datum a fáze sezóny vlevo, další událost se znakem soupeře, pokladna a vedení, vpravo šikmé .fm-go POKRAČOVAT.

## Kolo 38 – sociální síť do hloubky, nová sestava (2026-12-01)
- Síť: sledující (S.followers, rostou s náladou), konec sezóny (titul / postup / sestup), rozhovory s hráči (socialTalk – nespokojený hráč píše a média spekulují), návrat po zranění, odchovanec v A-týmu, zázračné dítě v akademii, únik informace o skautování (25 %), spekulace o odchodu hvězdy (socialRumour, −2 morálky), příspěvek střelce, tlak na trenéra při důvěře vedení pod 30 %.
- Příspěvky klubu (CLUB_POSTS: poděkovat, pozvat na domácí zápas (+5 % vstupného), uklidnit, pochválit mládež, přivítat posilu), jednou za 3 dny; odpověď na kritiku (replyPost klidně +2 nálady / ohradit se −2,5 nálady, +1 morálky týmu).
- Sestava (TacticsScreen): vlevo záložky Sestava | Rozestavení a pokyny; hřiště .fm-pitch-ui s dresy v barvách klubu (KitMark), rating na pozici, ± proti CA, tečka nálady, kondice pod jménem; náhradníci a mimo nominaci jako karty (BenchCard, drag & drop zůstal); vpravo PlayerInfoPanel (velké CA, pozice, kondice, morálka, 7 atributů s barevnými pruhy, porovnání s hráčem pod myší, AttrRadar).

## Kolo 39 – vesnická hřiště, ikona trenéra (2026-12-01)
- venue.js: VAR (podle seedu klubu) = barva zábradlí, zdi a střechy kabin, poloha kabin (CX vlevo/vpravo, průchod v zábradlí se posune), druh okolního lesa (listnatý, smrky, smíšený, topoly, sad, břízy), hustota, kostel s věží, ručně otáčená tabule skóre, sítě za brankami, pole za hřištěm, vlajka v barvách klubu, krytá dřevěná tribunka, počet domků.
- Stromy: listnaté = kmen + shluk 6–9 nepravidelných koulí (zvlněný ikosaedr), smrky = kmen + 4 patra kuželů, topoly, břízy (bílý kmen), ovocný sad v řadách, stromořadí podél cesty. Vše instancované (3 InstancedMesh).
- stadium.js: seed = FNV hash id domácího klubu (dřív délka id → mnoho stejných hřišť).
- Nová vývojová stránka ?venue=1 (src/match/dev/VenueLab.jsx): náhled hřišť pro různé kluby, úroveň village/small, kamery tv/behind/far.
- Domů: ikona trenéra = černobílá silueta s kravatou (CoachIcon), pověst jako 1–5 hvězd.

## Kolo 40 – jednací místnost a balíček se skutečnými jmény (2026-12-02)
- Přestupy (blok „JEDNACÍ MÍSTNOST“): tlačítko Jednat na trhu i v hledání → talkOpen (b.status 'talk', b.talk {phase club/player/done, persona tvrdy/ferovy/chudy, mood 0–100, rounds, cur, lastV, log, mgr, agent}). Bez čekání na herní dny.
- Klub: talkOffer {amount, split, sellOn, swap: max 2 naši hráči} → hodnota = peníze × (splátky) × (podíl) + talkSwapValue (klub chce jen hráče do −8 CA své síly, do 32 let, víc ocení jeho pozici; hráč nejde o hodně níž). Přijme ≥ požadavek nebo ≥ poslední protinávrh; pod 60 % urážka (−45 trpělivosti), jinak protinávrh posunutý o „give“ povahy, stejná nabídka −18. talkInsist: při ≥ 93 % ceny šance podle povahy. Trpělivost 0 nebo 7 kol = odchod od stolu, hráč blokovaný do konce okna (g.talkBlock).
- Hráč a agent: talkStartPlayer (nezájem lvl 0, odmítnutí slabšího klubu, konkurence přes enterTerms), talkTerms {wage, years, role, bonus} proti talkWageNeed, stejná trpělivost. talkFinish: buyPlayer, hráči z výměny přes aiMovePlayer do prodávajícího klubu, splátky, podíl, bonus a agent.
- Staré nabídky (makeBid/bidTick/answerBid/TermsDialog) zůstaly kvůli rozehraným hrám. Test: tests/talk.mjs.
- Server: ukládání a mazání kariéry jde ve frontě (cloudRun), smazání nepředběhne ukládání.
- Balíček se jmény: node tools/names_pack.mjs → data/pack/pro-postup-skutecna-jmena.json (z data/realita/realita-map.json + loga a fotky z data/pack). Jen osobní, není v gitu ani na webu.

## Kolo 41 – ratingy podle statistik, B-tým pod A-týmem (2026-12-02)
- realSquad: pořadí v kádru podle FACR_STATS (starty/kola × 7, střídání × 2, góly podle pozice max +3, kapitán max +1,5) proti průměru kádru; hráč bez statistik −2,5; náhoda ±1,5 (bez statistik dál ±4,5). Ruční boost hvězd a věk zůstaly. Evropské a světové kluby mají ratingy z dat (EURO_SQUADS, WORLD_STARS), ty se nemění.
- capReserve: hráči B-týmu nejvýš o 1–4 pod 11. nejlepším hráčem A-týmu (dřív v okresu i o 15 nad). Při založení kariéry a jednou pro rozehrané (g.resCap). Test: tests/reserve.mjs.
- Transfermarkt se nestahuje (podmínky webu, prodávaná hra).
- Finance amatérů: financeBase počítá férovou mzdu s minimem 100 Kč (jako fairWage). Dřív okresní kluby s B-týmem platily dvojnásobné mzdy, ale příjmy jim nerostly, a za sezónu prodělaly 50–90 tis. bez zásahu hráče. Tlumočník pro nešťastného cizince u amatérů nejméně 500 Kč (dřív 5000).

## Kolo 42 – cesta z okresu nahoru (2026-12-02)
- financeBase: minimum podle soutěže 24 × férová mzda (průměr ligy + 1). Po postupu má klub příjmy nové ligy, i když kádr zaostává (8. → 5. liga se stejným kádrem asi 1,9×).
- promoGrant v startNewSeason po postupu: PROMO_GRANT (9: 50 tis. … 4: 700 tis., 3: 3 mil., 2: 12 mil., 1: 40 mil.), 60 % do přestupového rozpočtu.
- Talenty u amatérů (yTier ≥ 4): při náboru s 40% šancí „rozkvete“ dorostenec 14–17 let (PA 68–82, p.wk). makeYouth: wk u amatérů PA aspoň 68–82.
- Nabídky: isTalent (≤ 21 let, PA ≥ CA + 8), talentValue = calcValue(PA − 10, 21) × 0,15 (PA 80 asi 1,9 mil.), kupci z klubů se silou PA − 12 až PA + 4.
- Výchovné: prodej odchovance (p.j) +15 % od kupce, p.edu = náš klub; při jeho dalším přestupu (aiMovePlayer s cenou) dostaneme 15 %.
- Simulace 10 sezón jednoduchým trenérem z 8. ligy (6 běhů): jednou až do 1. ligy, jednou do 4., jinak 6.–8. liga nebo odvolání. Test: tests/climb.mjs.
- seniorize(p, g, cid): plat absolventa akademie = min(starý vzorec s minimem 400, fairWage podle wageMult cílového klubu). Okresní kluby tak platí stovky, ne pevných 400. ensureV5 jednou (g.ywFix) opraví absolventy do 21 let s platem přesně 400 v amatérském klubu. U amatérů hláška „přechází do A-týmu, odměna X“ místo profesionální smlouvy.
- Opraveno: jednání o prodeji zaokrouhlovalo na desetitisíce, malé částky se po „+25 %“ nezměnily.
- Prodej v jednací místnosti (místo tlačítek +10/25/50 %, negotiateOffer smazán): sellTalkOpen/sellTalkAsk/sellTalkInsist, stav v m.offer.talk. Kupec má skryté maximum T.max = nabídka × SELL_TOP (tvrdý 1,18, férový 1,35, chudý 1,12) × 0,92–1,08, přidává podle TALK_PERSONA.give, trpělivost a 7 kol jako u koupě. Rozumné jednání dá zhruba +10–15 %, dvojnásobek kupce vyžene.
- Profi kluby: splátky (druhá polovina v g.receivables, přijde v payInstallments další sezónu) a podíl z dalšího prodeje (p.ourCut, vyplatí se jednou v aiMovePlayer).
- Posuvníky na peníze (FineRange, AmountInput): tlačítka − a + s krokem 1-2-5 asi na 1/200 rozsahu (fineStep), mřížka zarovnaná na kulatá čísla, částku jde napsat. Platí pro MoneySlider, rozpočty, nábor a prodloužení smlouvy.
## Kolo 35 – víc taktik, standardky a tréninkové dny
- Rozestavení navíc: 4-5-1, 4-4-1-1, 4-3-1-2, 4-3-2-1, 5-4-1, 3-4-1-2 (PRESET_KEYS → i AI je používá).
- Herní plány TAC_PLANS (vyvážená, kombinační, gegenpressing, rychlé protiútoky, hra po křídlech, nakopávané míče, zaparkovaný autobus): applyTacPlan nastaví g.style + g.tac; planOfTac pozná aktivní plán. UI: Sestava a taktika → Rozestavení a pokyny → „Herní plán“ (data-plans).
- Uložené taktiky g.tacSlots (3 místa A/B/C: formation, custom, style, tac, setp): saveTacSlot / loadTacSlot (při změně tvaru přeskládá sestavu) / clearTacSlot. UI „Uložené taktiky“ (data-tacslots).
- Standardky g.setp {corner zadni/predni/stred/kratce, fk auto/strela/centr, def zona/clovek/kombinace, back 2–4, ck/fkt/pk = id exekutorů}. AI: aiSetp(clubId) podle hashe. Engine: SP_SHARE 20 % šancí → resolveSetPiece (roh/přímý kop; SP_MATCH útočná varianta × obrana soupeře; hlavičky top hráčů vs obránci; počet vzadu = hráči ve vápně a riziko brejku po odvráceném rohu; trénink „standardy“ prep.sp 1,15 / spDef 1,12). Exekutor penalty sp.pk. Góly mají sp ('corner'/'fk') v m.goals i událostech, g.spStats {s, f, a} za ligovou sezónu. Průměr gólů se nezměnil (~2,4–2,7 dle běhu), ze standardek ~17 %, rohů ~10–11 na zápas. 3D přenos: událost s sp 'corner' + hlavička → rozehrání z rohového praporku (planner.js).
- Tréninkové dny g.training.days (7 čísel Po–Ne, 0 volno / 1 trénink / 2 dvoufázový). trainNorm: profi 5, úroveň 4–5 3, amatéři 2; defaultTrainDays. trainLoadGrowth = (počet/norma)^0,7 násobí růst A-týmu v trainingWeek. trainingDay (v processDay místo starého denního zranění): únava I.tired/norma za trénink (2× ×1,25, den před zápasem ×1,4), zranění 0,027/norma za trénink (2× ×1,3, den po zápase ×1,35), volný den +1,5 kondice. Výchozí plán = stejná zátěž jako dřív. UI: Trénink → „Tréninky v týdnu“ (data-trainweek, předvolby Lehčí / Obvyklý / Naplno, zápas a den před zápasem).
- Standardky UI: Sestava a taktika → záložka „Standardky“ (data-setpieces): rohy, přímé kopy, kolik vzadu, exekutoři (stupnice 0–50), bránění, přehled gólů a tip na příštího soupeře.
- Test: node tests/tactics.mjs – 0 chyb.

## Kolo 36 – specializace, podrobný trénink, další pokyny, výpomoc z A-týmu
- MGR_SPECS navíc: obrana (prep def ×1,02, spDef ×1,06), utok (att ×1,02, sp ×1,05), kondice (drain ×0,95, únava z tréninku ×0,7, zranění ×0,75, zotavení ×1,15/×1,3 ve volné dny), standardy (sp ×1,15, spDef ×1,12), vyjednavac (askingPrice ×0,92, termsDemand ×0,92, wageDemand ×0,94). SPEC_ATTRS: rychlejší růst atributů specializace. trainPrep = trainMix + specializace.
- (Náplň tréninku po dnech, 5 nových zaměření a 6 individuálních zaměření byly na přání uživatele v kole 37 vráceny zpět – trénink je jako v kole 35.)
- Karta Trénink už není ve FILL_TABS (celá stránka se posouvá), tabulky mají max-h-[75vh]. Opraveno: na lg obrazovce nešla posouvat.
- Taktika: DEFAULT_TAC navíc through (stred/mix/kridla → centry a střelci ze středu), tackle (mirne/normal/tvrde → fauly, karty, šance soupeře ×1,05/1/0,95), ls (malo/normal/hodne → střely z dálky ×0,45/1/1,8), trap (ofsajdová past: +7 % ofsajdů, ale +8 % průnik za obranu), waste (od 65. min při vedení: šance ×0,8 pro nás / ×0,9 soupeř, žluté za zdržování). tx(t, k) = hodnota s výchozí. UI v Týmových pokynech (data-tacchoice).
- Standardky přeladěny (delivery 0,62, pg ×1,2): góly 2,61/zápas proti 2,59 před standardkami (4 semínka × 1200 zápasů), ze standardek ~23 %.
- B-tým (RESERVE_PARENT[g.clubId]): záložka „A-tým a rezerva“ → AHelpScreen (data-ahelp). requestAPlayer: v týdnu před zápasem, max A_HELP_MAX = 3 hráči, každý jednou na zápas; ochota aHelpChance podle pořadí v A-týmu (základ 11 skoro nikdy), věku ≤ 21, p.bench, kondice a vztahu g.aHelp.rel. Hráč se přesune do B-týmu s p.aLoan {from, back, b0}; aHelpReturn v processDay po dni zápasu (a v endSeason) ho vrátí, upraví vztah (+2 odehrál, −4 nenastoupil, −6 zranění) a pošle zprávu. Mzda se nepočítá, nejde dát na listinu ani přesouvat v profilu.
- Test: node tests/bteam.mjs – 0 chyb.

## Kolo 37 – vrácení tréninku, vlastní systémy standardek, rozhodování v zápase
- Trénink vrácen do stavu kola 35 (bez náplně po dnech, bez nových zaměření). Zůstala oprava posouvání karty Trénink a účinky specializace Kondiční trenér.
- Nacvičené varianty (sp.routines, max SP_ROUTINES_MAX = 6 na rohy i přímáky): {id, kind corner/fk, name, w 1–3, deliv SP_DELIV (vysoky/prudky/zeme/kratce), zone SP_ZONE (predni/stred/zadni/penalta/hranice), swing SP_SWING (dovnitr/ven), fkType FK_TYPE (strela/centr/nakratko), aim FK_AIM (kolem/pres/pod/brankar), taker, target, blocker, edge}. saveRoutine / deleteRoutine / cleanRoutine; pickRoutine podle váhy, bez variant basicRoutine z výchozího nastavení.
- resolveSetPiece(m, side, F): F = vynucené volby (kind, routine nebo jednotlivé klíče). Zóna × obranný systém (SP_ZONE.def), blokař (+5 % doručení, 7 % faul v útoku, menší vyběhnutí brankáře), dorážka z hranice (22 % po neúspěchu), čitelnost m.spUse (stejná varianta opakovaně ×0,93 až 0,78). Bránění: sp.posts 0–2 (hlavičky ×0,95 za hráče, ale soupeř silnější ve vzduchu), sp.up 0–2 (brejk po odvrácení 6 % za hráče, ve vápně chybí). AI má posts/up z hashe.
- Penalty: penaltyDuel (směr L/C/R z pohledu střelce, nahoru/po zemi, skok brankáře). penPref = zvyk střelce (strHash), aiPenShot / aiPenDive. Bez volby trenéra zůstává starý vzorec.
- Rozhodování v zápase: sp.penAsk (obě strany), sp.spAsk off/corner/all (jen naše). stepMinute při takové situaci nastaví m.spAsk a skončí; simulateMinute vrátí původní zápas s paused + spAsk (minuta se neodehraje). decideSetPiece(m, volba) nastaví m.spForce a minutu odehraje (vynucená strana + standardka). simulateToEnd spAsk maže. UI: SpDecisionDialog v MatchScreen (data-spdecision), BoxPicker (vápno se zónami), GoalPicker (branka), RoutineForm, RoutineDialog, RoutineList; panel Standardky (rohy, přímáky, exekutoři, bránění, rozhodování v zápase).
- Góly: 2,56/zápas (dřív 2,59), ze standardek ~22 %. Test: node tests/setpieces.mjs – 0 chyb. Ověřeno v prohlížeči: dialog přímého kopu v 31. min, volba centru na zadní tyč se odehrála jako hlavička na zadní tyči.
- Kolo 37b: „Radit hráčům“ místo spAsk – tabulka AdviceTable (data-advice): askFk (přímé kopy), askCorner (rohy), penAsk (penalty), zaškrtávátko Vše + tlačítka Vše / Nic; spAdvice(sp) převezme starší spAsk. sp.askAlways „Vždy se zeptat, jestli chci radit“: při každé naší standardce i penaltě (obě strany) se nejdřív ukáže předotázka (m.spAsk.prompt, data-spprompt) Radit / Nechat na hráčích; zaškrtnuté situace jdou rovnou do rady. „V tomto zápase se už neptat“ vypne v zápase všechny dotazy.
- Pozn.: tests/talk.mjs občas spadne („jednání se neotevřelo“) i na verzi před koly 35–37 – náhodný případ, ne regrese.
- Zápasová obrazovka: tlačítko celá obrazovka (Fullscreen API na .fm-stage, kde chybí, třída fm-kino přes celé okno, klávesa F), skrytí panelů (statistiky, ovládání, lišta hráčů; klávesa H). Ovládání je sbalené do jednoho řádku, sestřih, kamera a auto 1× jsou pod tlačítkem s ozubeným kolem i s popisem režimu. Výška plochy calc(100dvh − 9,5rem), dřív zajížděla pod spodní lištu.
- Režimy přejmenované na Sestřih / Rozšířený / Celý zápas a víc odlišené (sim.js targetScale: klidné pasáže 2,4× a 1,7×). Při 1×: sestřih asi 9–11 min, rozšířený 12–16, celý 22–27.
- Lišta hráčů seřazená od brankáře po útok s pozicí. V panelu střídání je lavička nahoře se zbývajícími střídáními, po výběru hráče na hřišti náhradníci ukazují vhodnost na jeho místo.
- tools/sim_check: m0 „nedohrán“ je zastavení kvůli zranění hráče našeho týmu (m.paused, čeká na střídání), ne chyba simulace.

## Kolo 41 – A/B týmy cizích klubů, lavička 11, zrychlení po šanci, hostování
- Cizí kluby: aiResParent / aiResPairs (domácí B-týmy, jejichž A-tým se sleduje; ne náš klub ani naše rezerva). ensureReserveSquads(g, cap) načte kádr B-týmu (cap: B ≤ 11. nejlepší A − 1) – createGame / startNewSeason / týdně; startNewSeason ty kádry nemaže. aiReserveTick v pondělí: návrat zapůjčených (A má < 17 zdravých, ≥ 3 zranění, hráč vyrostl, nebo po 6 týdnech 20 %), náhradníci od 19. místa (≤ 23 let nebo ≥ 4 zápasy na lavičce, ne krátce po návratu) do B (30 %, max 2), povýšení z B (ovr ≥ 18. nejlepší A, mladí o 1 méně, talenty). p.abFrom / abSince / abBack, g.abLog (80). abNews: zpráva o přesunech v naší soutěži jednou za 4 týdny, skautská zpráva, když se příští soupeř posílí z B. ClubModal: B-tým / A-tým, seznam přesunů (data-abmoves), štítek „z A-týmu“. 36 B-týmů bez napojení nemá A-tým ve hře. Test: tests/abteams.mjs.
- BENCH_SIZE 7 → 11 (repairLineup doplní lavičku i ve starých hrách).
- Zpomalení na klíčový moment: výchozí návrat zrychlení po akci (SLOW_DEFAULT.resume true, rv 2 přepne starší uložená nastavení); port.js vrátí zrychlení i při skoku (poločas, přeskočení).
- Hostování: requestLoan (okno, max LOAN_MAX = 4, místo v kádru, zájem hráče, loanTerms: ochota podle pořadí v kádru, věku, lavičky, ligy; share = podíl platu, fee u opor profi klubů; jednou za sezónu na hráče g.loanAsk) → loanIn (položka trhu source 'loan' → buyPlayer). loanOfferTick ve středu v okně (45 %): náhradník od 16. místa domácího klubu ±1–2 úrovně, ≤ 24 let, CA kolem našeho 14. hráče → zpráva s m.loanOffer {cid, pid, share, fee, exp, status}; respondLoanOffer; LoanOfferView v poště, LoanDialog z hledání hráčů (tlačítko Hostování). Návrat na konci sezóny returnLoans. Test: tests/loans.mjs.
- Kolo 41b – statistiky hráčů ve všech ligách: quickStats teď běží pro každý načtený klub v nepodrobných soutěžích (kromě naší rezervy), jádro statsMatch(sq, lineup, gf, ga). Ostatní kluby: shadowStatsLeague dopočítá ze skutečných výsledků (L.res) zápasy, góly, asistence, známky a karty na hráče stínové databáze (withSeed podle ligy/kola/zápasu → stejné při každém spuštění, ukládá se jen do paměti; SHADOW.st = zpracované zápasy, přírůstkově). shadowReady, SH_LINEUP (sestava stínového klubu). buildShadow po načtení soupisek dopočítá všechny ligy po dávkách 25 (~2 s celkem v polovině sezóny), searchPool pak jen přírůstkově. topScorers funguje pro všechny ligy; Soutěže → Nejlepší střelci vždy (sledování soutěže zůstává jako volba). adoptShadow / ensureReserveSquads převezmou hráče i se statistikami. Test: tests/allstats.mjs (góly hráčů = góly klubů v tabulce).
- Kolo 41c: oprava pádu záložky Standardky – aiSetp používal znaménkový posun (h >> 3) na kladném strHash → záporný index → undefined systém obrany (pád u tipu na příštího soupeře) a u ~poloviny klubů NaN ve standardkách (nikdy gól). Teď h >>> n; test v setpieces.mjs. Góly po opravě ~2,65/zápas. Sestava: náhradníci a mimo nominaci ve sloupci vedle hřiště s vlastním posuvníkem (lg+, data-side-lists), přetahování bez posouvání stránky. ensureV8 doplní lavičku na 11 i ve starých hrách.
- Kolo 41d: Profil klubu (ClubModal, Modal wide="x" max-w-6xl) ukazuje soupisku každého klubu jako tabulku podobnou našemu Kádru (avatar, zápasy/góly/asistence/známka, věk, CA, PA, hodnota, plat, role podle pořadí v kádru, zájem hráče, filtr pozic) i u nenačtených klubů (stínová databáze + dopočtené statistiky). Akce: profil, sledovat, Jednat (marketEntryFor → talkOpen → TalkRoom), Hostování (LoanDialog); dialogy se kreslí vedle Modal kvůli backdrop-filter. Toast z-[120] (nad všemi okny). Zpevněné náhodné kontroly v tests/setpieces.mjs.
- Kolo 41e – naši hráči na hostování: p.loanListed (toggleLoanListed; tlačítko „Nabídnout k hostování“ v profilu hráče a „K hostování“ v Přestupech u vlastních hráčů). loanOutOfferTick denně v okně (12 % na nabídnutého hráče): načtený domácí klub o 0–2 úrovně níž, kde by hráč byl v top 14 → zpráva m.loanOutOffer {cid, pid, share 50–100 %, fee, exp}. respondLoanOutOffer: hráč do klubu s p.loan {from: náš klub, out}, g.loanOut [{pid, cid, share, w}], zbytek platu v wageBill (loanOutWages). returnLoansOut (v returnLoans – konec sezóny, změna klubu) vrátí hráče se zprávou o zápasech a gólech. Přestupy: sekce „Naši hráči na hostování“. LoanOutOfferView v poště. Test v tests/loans.mjs.
- Kolo 41f – výměny mimo hřiště: swapSquadSpots(g, a, b, restIds): lavička ↔ lavička (pořadí g.bench), mimo nominaci ↔ mimo nominaci (pořadí g.restOrder, Sestava ho používá k řazení), lavička ↔ mimo nominaci (prohodí). V Sestavě kliknutím na dva hráče mimo hřiště nebo přetažením karty na kartu (data-pid, modrý rámeček). Test v tests/tactics.mjs.
- Kolo 41g – v zápase volné posouvání po trávníku: TacticalOverlay přetažení hráče z hřiště na prázdné místo (grassKeyAt → klíč grass:x,y, x 4–96, y 8–79) nebo klik na hráče a pak na trávník → draftMove s rolí podle roleOf (OZ, SZ, DZ, křídla…); brankář se takto neposouvá. Náhled zelené značky s názvem pozice, hláška s vhodností. Potvrzení přes applyMatchPlan (ověřeno: SZ → OZ).
- Kolo 41h: Sestava – přetažení karty na kartu ve stejném seznamu (lavička / mimo nominaci) hráče přesune na to místo a ostatní posune (swapSquadSpots insert); mezi seznamy a kliknutím se prohazuje. Profil hráče už neukazuje blok „Skutečnost, podzim 2026/27“ (data FAČR zůstávají jen pro ratingy).
- Kolo 42 – Soutěže → Statistiky (StatsScreen, data-teamstats): výběr země, soutěže a týmu; „Kde vynikáme / Kde zaostáváme“ (4 nejlepší a nejhorší pořadí), 28 týmových statistik ve skupinách Útok / Hra s míčem / Obrana / Disciplína s hodnotou, průměrem soutěže a pořadím „X. z N“, vpravo žebříček vybrané statistiky. Engine: f.st u zápasů naší soutěže (střely, na branku, xG×100, držení %, rohy, fauly, ŽK, ČK – skutečné), leagueTeamStats(g, lg) sčítá zápasy (naše soutěž g.fixtures, ostatní leagueRoundsView), matchSheet dopočítá přihrávky, driblinky, centry, odebrání, zachycení, hlavičkové souboje, ofsajdy, velké šance z teamProfile (průměrné atributy top 13, brankář, taktika) a výsledku (withSeed → deterministické). TSTAT_DEFS (hi = vyšší je lepší), leagueStatRanks. Cache v paměti. Test: tests/teamstats.mjs.
- Rohové kopy: výchozí rozehrání „Mix“ (SP_CORNER.mix – každý roh náhodně zadní/přední tyč, malé vápno, krátce). Test v setpieces.mjs.


## Přepracování zápasu, krok 1: obrana (2026-12-02)
- Naměřeno před změnou (24 zápasů): 55 % střel nohou ze hry bez obránce, nejbližší obránce medián 5,6 m. Po změně 15 % a 2,7 m.
- shape.js: společná linie obránců (lineU), poslední dva obránci nevystupují k míči dál než 4 m, po překonání návrat mezi míč a branku (obránci urg 0,9, záložníci 0,75). Výsledky dál určuje engine.
- sim_check.mjs: dvě nové kontroly (střelec sám 3–20 %, obránce do 3,5 m) a přeskakování rozhodnutí a upozornění pro trenéra.
- Další kroky plánu: standardky na nejvýš 3 kliknutí v obrázku, víc druhů šancí, taktika viditelná na hřišti (hřiště dnes čte jen tempo, šířku, výšku obrany a presink), role hráčů.
- Kolo 42b – po zápase tlačítko „Statistiky“ vedle „Pokračovat“ (data-matchstats-btn) → MatchReportDialog (data-matchreport): skóre, střelci s minutou a asistencí, týmové statistiky (držení, střely, na branku, xG, rohy, fauly, karty), hráč zápasu, tabulky obou týmů (pozice, góly, asistence, karty z e.yellow/e.sentOff, známka, střídání ↑/↓ minuta z inMin/outMin).
- Kolo 42c: konec zápasu – pod hráčem zápasu kompaktní statistiky MiniMatchStats (střelci s asistencí, držení, střely (na branku), xG, rohy, fauly, karty; data-ministats) a odkaz „Známky všech hráčů“ (otevře MatchReportDialog). Řádek xG/střely pod skóre jen o poločase.

## Zápas, 2. kolo: obrana podle úkolů, skutečné standardky, jednoduché okno (prosinec 2026)
- `shape.js`: obrana má úkoly (`defJobs`: kdo napadá, kdo jistí, kdo koho hlídá), mění se nejdřív po 0,6 s. Obránci couvají před rozběhnutým hráčem dřív, než je předběhne. Hráč s míčem je pomalejší než bez něj (strop v `moveAgent`).
- `planner.js`: `pushChance` střídá druhy šancí (únik, zpětná, narážečka, změna strany, klička, sólo, hranice vápna, z dálky) podle taktiky. Při úniku drží linie vysoko (`W.high`) a míč letí za ni (`planBehind`), obrana se musí otočit (`W.beaten`).
- Rohy a přímé kopy z enginu se zahrají doopravdy z místa (`spKick`): zeď, plné vápno, přímá střela přes zeď.
- Komentář nesmí tvrdit nic, co není vidět. Obecné věty (MISS_T, SAVE_T, GOAL_T, POST_T, FILLER_T) nemluví o hlavě, rohu ani ofsajdu. Na hlavičky jsou vlastní věty.
- Okno standardky v zápase (`SpDecisionDialog`): jeden obrázek, klik do něj situaci hned zahraje. Způsob centru si hráči zvolí podle místa (`SP_PLAY`).
- Obdélníky, proužky a štítky jsou hranaté. Kruhy (portréty, čísla, tečky, ukazatele kondice) zůstávají kruhy.

## Stadion a rozpočet, 1. krok (prosinec 2026)
- `g.stad` (jen klub hráče, `stadOf` ho doplní i starším hrám a po změně klubu): stupně částí `lv`, stavby `build`, půjčka `loan`, zájem fanoušků `fans`, cena lístků `price`, výjimka `grace`. Data v `STAD_PARTS`, `STAD_CAP`, požadavky soutěží v `STAD_REQ`.
- Vstupné = návštěva × lístek (`stadGate`). Lístek se počítá zpětně z `financeBase × homeGateK`, takže na startu vychází stejně jako dřív. Návštěvu omezuje kapacita.
- Dotace 40 % na to, co chce naše nebo o stupeň vyšší soutěž. Po postupu sezóna výjimky, potom pronájem (polovina vstupného, výhoda domácích 1,04 místo 1,08).
- `g.budget.stadium`: 12 % pokladny na sezónu, z dotace za postup jde nejdřív na chybějící části (nejvýš 70 %). Posuvník `setStadBudget` přesouvá mezi přestupy a stadionem. Půjčka jedna, 36 splátek, +10 %.
- Kabiny, trávník a osvětlení pomáhají jen o kolik jsou nad požadavkem ligy, aby se nezměnila obtížnost dnešních her.
- UI: Klub → Stadion (`StadiumScreen`, `StadPic`). Test `tests/stadium.mjs`.

## Stadion ve 3D, 2. krok (prosinec 2026)
- `groundOf(game, match)` → `deps.ground` → `buildStadium`. Doma vlastní stupně a obsazenost podle čekané návštěvy, u soupeřů jen velikost tribun podle soutěže (`stadSize`), neutrální půda a kluby bez ligy = velký stadion jako dřív.
- `venue.js`: tribuny pro stupně 0–10 (`GROUND_STANDS`), kabiny 0–4, sloupy osvětlení, vyšlapaný trávník, občerstvení, rozestavěná tribuna (čtvrtina prázdná, lešení, jeřáb). Stupně 0–1 vesnice, 2–5 malé město, 6–7 ligový stadion mezi domy, 8+ velký.
- Bez zápasového osvětlení (stupeň 2) se doma hraje vždy za světla.
- Laboratoř: `?venue=1&stands=4&cabins=2&pitch=1&lights=2&food=2&build=1&view=tv`.

## Standardky po zákroku, podoba hráčů a knihovny (prosinec 2026)
- Dotaz na standardku: engine uloží `spAsk { kind, side, ready:false, lead:{by,on,z,tk} }`. Přenos (`startAsk` v planner.js) nejdřív přehraje faul nebo sražený centr, zavolá `onAsk` → `ready:true` → teprve pak `SpDecisionDialog`. Pojistka 45 s v MatchScreen. Nezeptané standardky (soupeř, vypnuté dotazy) mají stejnou předehru.
- Události standardek nesou `lead, spz, dv, tk, aim, pdir/phigh/pdive, spx/clr`. `setPiecePlan` z nich zahraje přesně zvolené místo, způsob, směr i skok brankáře. Odvrácený a sebraný míč má beat `deliver`.
- Výběr je zapnutý vždy (`DEFAULT_SETP`, jednorázově i ve starších hrách `g.askV2`). Rohy mimo engine už přenos nevymýšlí a obyčejné fauly nejsou před vápnem.
- Faul: skluz, faulovaný padá a leží (`fall` v footballClips.js, `a.down`), nápis FAUL s oběma jmény.
- Kontrola: `node tools/sp_check.mjs 24` (předehra před dotazem a shoda s volbou).
- Postavy: `footballBody` v assets.js zeštíhlí CC0 model a přidá atributy `aBind/aArm/aNeck`, dres s límcem, manžetami, pruhem a znakem kreslí shader v character.js.
- Portréty (`portrait.js`) se fotí z 3D postavy, kreslené SVG je jen záloha. Fotky z balíčku mají přednost.
- Knihovny: Three.js už používáme. Z Yuky je převzatý jen princip odstupu hráčů (`separate` v sim.js), knihovna samotná ne (od 2022 bez údržby, vlastní řízení musí přesně sedět s předpovědí přihrávek). PixiJS, React Three Fiber a D3-Soccer by jen nahradily to, co máme. DiceBear a Multiavatar dělají komiksové postavy.

## Standardky v taktice na obrázku (prosinec 2026)
- `SetPiecesPanel`: záložky Rohy, Přímé kopy, Penalty, Bránění. Obrázek `SpAttack` je společný s oknem v zápase. Klik zapne místo (`toggleSpot`), druhý klik na vybrané ho vypne, u místa jde určit hráč (`setSpotTarget`).
- Místa se ukládají jako varianty v `setp.routines` (`id: spot-…`), engine je střídá. Starší výchozí rozehrání i vlastní varianty (blok, dorážka) platí dál, na obrázku je vidět jejich místo. Starší pojmenované varianty zůstávají jako tlačítka v okně v zápase.
- Volba v zápase bere hráče nastaveného k tomu místu. Dřív se mohl přimíchat hráč z jiné varianty.
- Pryč: formulář varianty, rotace, četnost, blokař a dorážka v ovládání.
- Oprava: černá obrazovka po výkopu – useEffect pojistky standardek (spAsk) byl v MatchScreen až za předčasným return, React spadl na „Rendered more hooks“. Přesunut nad return.

## Růst hráčů v amatérských ligách (prosinec 2026)
- Dospělý kádr (A-tým a B-tým) roste tréninkem i v `developmentTick` pomaleji: od 6. úrovně níž ×0,5, 4.–5. úroveň ×0,75 (`amateurGrowthK`). Akademie a letní skok beze změny.
- `developmentTick` platí i pro mladé soupeřů v naší soutěži, dřív rostli jen v létě.
- Měření 9. úroveň, do 19 let za sezónu: výchozí trénink +4,0 → +1,7, tři tréninky s vysokou intenzitou +6,6 → +3,1. Výhry a tempo postupů zůstaly podobné.
- Soupeři v naší lize mají morálku podle výsledků (`advanceRound`, dřív celou sezónu stejnou) a když by hráli se dvěma a víc hráči mimo pozici, trenér zvolí vhodnější rozestavení (`offPosition` v `buildMatchTeam`).
- Rozbor uložené hry (8. úroveň, 14 výher ze 17): rozdíl dělá přestavba kádru (volní hráči, brankář 25 → 36), výhoda formy a aktivní řízení. Očekávané výhry 70 %, zbytek náhoda.

## Taktika na hřišti, rozstřel v poháru
- **Pokyny v přenosu:** každý taktický pokyn mění chování hráčů v `src/match/sim` (tempo, délka přihrávek, směr útoku, šířka, presink, linie, protiútoky, tvrdost, ofsajdová past, zdržování, střely z dálky). O výsledku dál rozhoduje engine. Viditelnost měří `node tools/tac_check.mjs [zápasů] [výraz]`.
- **Ofsajdová past** vytáhne obranu výš (i nad strop daný linií), drží ji v jedné řadě a při přihrávce soupeře vystoupí.
- **Remíza v poháru:** dřív rozhodl skrytý náhodný los. Teď `shootout(m)` zahraje penalty se jmény střelců, uloží se do `match.so`, ukáže je `ShootoutPanel` a podle stejného výsledku se postupuje.
- **Pozor v `MatchScreen`:** komponenta má předčasný `return` (PreMatch). Hook za ním znamená černou obrazovku po výkopu. Hlídá to `node tests/hooks.mjs`.
- Kolo 42d – složka Zájem: g.shortlist [{pid, cid, name, pos, age, ovr, added}] (max 60), toggleShortlist, locatePlayer (načtené kluby → stínová databáze → volní hráči; najde i po přestupu). Hvězdička ShortlistStar v hledání hráčů, na přestupovém trhu a v soupisce klubu. Trh → záložka „Zájem (N)“ (ShortlistPanel, data-shortlist-panel): klub, věk, CA (+/- od přidání), PA, sezóna, hodnota, plat, zájem hráče, Sledovat / Jednat / Hostování / odebrat, řazení. Test: tests/shortlist.mjs.
- Kolo 42e – dorost: youthProg(age) = 40 % potenciálu ve 14 letech + 7 % za rok (19 let 75 %, max 90 %) místo +10 %/rok; použito v makeYouth, youthOppStr, yProg. Růst v akademii se zastaví na youthCap (PA × youthProg(věk + 1) + 2). ensureYouthCap (g.yCap2) jednorázově srovná starší hry (u U19 navíc ≤ nejlepší z B-týmu − 1). Liberec: U19 nahoře 53–57, B-tým 66–70.
- Čísla dresů: p.num v našem kádru (ensureShirtNumbers – brankář 1, obránci 2–6…, unikátní 1–99), setShirtNumber (obsazené číslo se prohodí), sloupec „Č.“ v Soupisce (NumInput, data-shirtnum). toMatchEntry nese num, numberTeam vlastní čísla zachová.
- Kolo 42f: zázračné děti (p.wk) v dorostu: ovr = PA × youthProg × 0,97 (U19 ≈ 66–70 při PA 92–99), srovnání ensureYouthCap je nebrzdí pod B-tým. Běžní dorostenci zůstávají pod B-týmem.
- Kolo 42g – 3 verze taktiky: tacSlots[i] = tacSnapshot (rozestavení + custom, sestava, lavička, mentalita, pokyny, standardky) + name/auto. g.tacActive = aktivní verze; syncTacActive po každé akci (v act) ukládá změny do aktivní, auto název tacAutoName („4-3-3 Kombinační hra“) dokud ji trenér nepřejmenuje. switchTac (prázdné místo = nová verze z aktuálního nastavení), loadTacSlot (nejdřív uloží aktivní, obnoví i sestavu a lavičku), renameTac, clearTacSlot (jedna musí zůstat). ensureTacVersions: starší hry → současné nastavení je verze 1. UI: TacVersionBar (data-tacversions) nahoře v Sestavě a taktice (přepnout, přejmenovat, smazat); starý blok Uložené taktiky z Pokynů odstraněn.

## Písmo tlačítek
- Všechna tlačítka: Barlow Condensed 600, velká písmena, dvě velikosti (malé 13 px, běžné 15 px). Hlavní `fm-go` je větší a kurzívou. Na mobilu zůstávají tlačítka v zápase na 11 px.
- Řeší to společné pravidlo v `GLOBAL_CSS` („Jednotná tlačítka“), ne třídy u jednotlivých tlačítek. Textový odkaz chovající se jako tlačítko dostane `fm-link`. Jména hráčů a řádky seznamů jsou data, ty zůstávají v Barlow.

## Animace rozhraní
- CSS je v `GLOBAL_CSS` pod „Animace“, celé v `prefers-reduced-motion:no-preference`, najetí myší navíc v `hover:hover` (mobil má jen stisk).
- Nástup karet (`fm-enter`) běží jen při prvním otevření obrazovky od spuštění hry. Čísla přes `<Num id>` se poprvé napočítají od nuly, potom jen když se změní. Skóre v přenosu se překlopí (`fm-flip`).
- Čára pod záložkami se záměrně neanimuje (přání uživatele).

## Souboj o hráče
- **Volní hráči:** každé pondělí (i mimo okno) `huntTick` vybere hráče, které chtějí kluby z naší soutěže a podobně silné z okolí (`rivalClubs`, `fitsClub`). Zájem je v `g.hunt = { [pid]: { clubId, due } }`, vidět je na trhu, v hledání a ve složce Zájem (`HuntNote`). Za 1–2 týdny tam hráč podepíše, pokud s ním nejednáme.
- **Jednání:** klub z `g.hunt` je v jednání vždycky jako konkurence. Jinak se konkurence najde u volného hráče v 55 %, u placeného v 35 % případů (jen u hráčů, kteří by nám pomohli). S konkurencí má jednání lhůtu i v jednací místnosti.
- **Prohraný souboj:** hráč opravdu přejde ke konkurentovi (`signRival`), dřív jen zmizel z trhu.
- V otevřeném okně berou AI kluby volné hráče zhruba stejně ochotně jako ostatní (`aiTransferTick`), dřív skoro vůbec.
- Strop ve `fitsClub` (průměr soutěže + 8) je nutný, bez něj se jeden klub nabaloval a za dvě sezóny měl sílu přes 50.
- Měření 8. úroveň, 16 kariér po 3 sezónách, hráč bere každou volnou posilu: náskok nad průměrem ligy ve 2. sezóně 3,2 → 2,0, ve 3. sezóně 2,7 → 2,1. Procento výher se nad rámec náhody nezměnilo. Test `tests/rivals.mjs`.

## Jména z balíčku na dalších zařízeních
- `PACK.names` (bez log a fotek) se po přihlášení uloží do `saves/<uživatel>/jmena.json` a na zařízení bez jmen se stáhnou. Značka `fm-jmena-na-serveru` brání opakovanému nahrávání.
- Smazaný balíček má `names: {}` (ne `null`), aby se jména ze serveru nevrátila.

## Penaltový rozstřel hraje trenér
- `soStart` → opakovaně `soKick(m, so, { taker, dir, dive })` → `so.w`. `shootout(m)` dohraje zbytek sám (i rozehraný), používá ho postup v pohárech a „Dohrát automaticky“. Stav je v `match.so`, takže se uloží s hrou.
- Směry 0/1/2 jsou vlevo/střed/vpravo z pohledu střelce. Konstanty `SO_AIM`, `SO_DIVE` a posuny šancí v `soKick` jsou vyvážené, při změně jedné je potřeba přepočítat ostatní. Hlídá `tests/mol.mjs`.
- Soupeř má oblíbenou stranu podle nohy (`soFav`), brankář soupeře čte, když kopeš víc na jednu stranu. Střelec kope znovu, až když se vystřídají všichni.

## Mobil (do 639 px)
- Široké tabulky s tlačítky používají `CardTable` místo `<table>`: na mobilu se z řádků stanou karty, popisky hodnot se berou z hlavičky (`data-l`). Řazení zůstává jako posuvná řádka nahoře. Nová tabulka hráčů má použít `CardTable`.
- Tabulka ligy (`fm-ltable`) na mobilu schová V, R, P, +/− a formu přes pořadí sloupců (`nth-child`). Při změně sloupců uprav i CSS.
- Hlavní menu jsou ikony s popiskem, všechny sekce jsou vidět najednou. Hřiště v sestavě je na mobilu vyšší (68/112).
- Přenos na mobilu vyplní plochu mezi menu a lištou: 119 px v `.fm-stage` je výška menu (55) a lišty (64).

## Trenér soupeře
- **Čtení naší hry:** `g.tacHist` = otisky taktiky (`tacSnap`) z posledních 5 soutěžních zápasů. `coachRead(g)` najde nejčastější podobu, `readOf` = znalost × podobnost (`tacSim`) s tím, co hrajeme teď. Soupeř ji má v `T.read`, kvalitu trenéra v `T.coach` (`coachQ`, vyšší soutěž = lepší).
- **Účinek:** ve `stepMinute` snižuje naše šance nejvíc o `READ_MAX` 13 %, nečekaná hra je zvedne o `READ_SHOCK` 6 %. Platí jen proti hráči, zápasy AI–AI se nemění.
- **V zápase:** `coachReact` ve 25., 46., 60. a 75. minutě doplní znalost a jednou nasadí protitah (`counterTac`, vidět i na hřišti). Na skóre, oslabení a přesilovku reagují všechny AI týmy (útok s dalším útočníkem, vabank, zatažení).
- **Měření (8000 zápasů, 1. liga):** dřív 1,47 bodu na zápas, teď 1,36 při pořád stejné hře, 1,43 proti soupeři, který nás nezná, 1,48 proti němu se změnou pokynů po přestávce. 8. liga 1,71 → 1,62 / 1,66 / 1,71. Góly AI–AI beze změny. Samotné posuvníky soupeře mají účinek jen kolem 0,1 gólu, proto je potřeba `READ_MAX`. Hlídá `tests/coach.mjs`.

## Oznámení, přetékání a střídání
- **Oznámení v zápase:** simulace dává `S.overlay` (`text`, `sub`, `team`, `goal`), 3D i 2D hřiště ho jen předá přes `onAnn` a kreslí ho `MatchBanner` v jsx. Texty neměň, podle nich píská `audioDirector.js`.
- **Přetékání:** `.truncate` se v obsahu, oknech a spodní liště zalamuje (pravidlo v CSS u `.fm-root`). Výjimky: jmenovky dresů a pás hráčů v přenosu.
- **Sestava:** hřiště se vejde na výšku okna, dresy se zmenší (`kitK`). `touch-none` mají jen dresy, aby šlo na mobilu scrollovat.
- **Profil hráče:** mapa pozic je první v prostředním sloupci (na mobilu hned pod jménem).
- **Střídání v zápase** (`TacticalOverlay`): stejné dresy, karty `BenchCard` a `PlayerInfoPanel` jako v Sestavě. Karta náhradníka ukazuje přesnou pozici, další pozice se znalostí od 60 % a po výběru hráče na hřišti znalost a sílu na jeho místě.

## Kolo 43: hlavní menu a 3 sloty kariér, specializace Lovec talentů
- **Menu** (`MainMenu`): po načtení hry a tlačítkem s domečkem v horní liště (místo „Nová kariéra“). Nabízí Pokračovat v kariéře, Nová kariéra (výběr slotu, pak `StartScreen`) a Načíst kariéru (3 sloty, smazání, načtení ze souboru). Rozehraný zápas se při otevření menu pozastaví.
- **Sloty:** klíče `fotbalovy-manazer-cz` (slot 1, staré uložené hry), `-2`, `-3`. Krátký popis slotu je v `<klíč>-info`, aktivní slot je v `fotbalovy-manazer-cz-slot`. Na serveru jsou soubory `kariera.json`, `kariera-2.json` a `kariera-3.json`. Kariéra, která je jen na serveru, se v Načíst kariéru dá stáhnout.
- Obsazený slot se přepíše až po výběru klubu. Konec kariéry slot vymaže a vrátí hráče do menu. Když je úložiště plné, objeví se upozornění.
- **Lovec talentů** (`skaut`): skauti hledají o 30 % rychleji, odhad je přesnější (kvalita skauta +0,12) a klub má jednoho skauta navíc zdarma.

## Kolo 44: Letní příprava (víc turnajů, žádný turnaj, přáteláky)
- `setupPre` dává každou sezónu 3 pozvánky do `g.pres`: silný turnaj (Rakousko u 1. a 2. ligy, jinak silnější domácí soupeři, odměny ×1,3), turnaj u soupeře (×0,9) a vlastní turnaj doma (×0,6). Soupeři se mezi turnaji neopakují. Starý `g.pre` se při načtení převede do `g.pres`.
- Na začátku sezóny vyskočí okno `PreseasonModal`, dokud `g.prep.seen` není true. Hráč v něm vybere libovolný počet turnajů, nebo „Nejet na žádný turnaj“, a může rovnou domluvit přáteláky. Potvrzení dělá `decidePreseason(g, ids)`. „Rozhodnu později“ okno zavře a na Přehledu zůstane pruh s tlačítkem Vybrat turnaje.
- Před 1. kolem se vejdou až 3 přáteláky. Letní zápasy se hrají od 4. 7. každý druhý den, takže i 3 turnaje a 3 přáteláky skončí před ligou.
- Test: `tests/preseason.mjs`.

## Kolo 45: Stadiony podle skutečnosti
- `STAD_REAL`: skutečná kapacita a tvar stadionu u českých klubů 1. a 2. ligy a u několika klubů ČFL a MSFL. Tvary: A uzavřená aréna, U tři strany, D dvě dlouhé tribuny, T atletická dráha, M hlavní tribuna.
- Ostatní kluby dopočítá `clubStadium(id, tier)`: zahraniční podle rozpočtu (√rozpočet v mil. × 800) nebo síly, české podle soutěže. K tomu malý rozptyl podle klubu. Tvar se vybere podle velikosti stadionu.
- Vlastní stadion: `g.stad.seats` je přesný počet míst a `lv.stands` je stupeň podle kapacity (aspoň takový, jaký chce soutěž). Rozšíření tribun násobí místa poměrem stupňů. Starší uložené hry dostanou skutečnou kapacitu přes `ensureStadSeats`, pokud hráč tribuny výrazně nerozšířil.
- 3D: `formStands(cap, form)` ve `venue.js` dopočítá řady a tribuny z kapacity (asi 2 místa na metr řady, nad 26 řad dvě patra). U tvaru T kreslí `stadium.js` atletickou dráhu. Náhled: `?venue=1&stands=7&cap=15123&form=T&view=roh`.

## Kolo 46: Liberec B a obrázek z odkazu
- **Liberec B (`cze-043`):** data z FAČR měla správné hráče, ale špatný věk a pozice. 11 z nich navíc byli hráči A-týmu, takže byli ve hře dvakrát. Soupiska je teď podle Livesportu 2026/27: 24 hráčů bez A-týmu, přibyli Matěj Dvořák, Samuel Zelenka a Filip Kavan.
- V rozehrané hře klub jednou přestaví `ensureRosterFix` (seznam `ROSTER_FIX`). Vlastní tým nebo naše béčko jen dostane opravený věk a pozice.
- Skutečná jména nových hráčů jsou jen v osobním balíčku: `data/pack/ProPostupDatabaze.json` (není v gitu).
- Ostatní béčka mohou mít podobnou chybu (věk a pozice z importu). Kontrola: porovnat REAL_SQUADS se soupiskou na Livesportu.
- **Fotka hráče z odkazu:** `imageUrlToPhoto` opraví odkazy z Google obrázků a Wikimedie, ověří, že se obrázek načte, a když web dovolí, uloží ho do hry jako 150×150 px. Jinak uloží adresu a obrázek se načítá bez referreru. U špatného odkazu hra poradí, jak zkopírovat adresu obrázku.

## Kolo 47: Hostování s klauzulí na přestup
- `buy: { type: 'opt' | 'obl', price }` je u hostování v `p.loan.buy` (naši hráči jinde i v `g.loanOut[i].buy`). Opce znamená, že se kupující rozhodne. Povinný přestup proběhne sám po sezóně.
- **Žádost o hostování** (`LoanDialog`): volba Bez klauzule, Opce nebo Povinný přestup a cena (30–250 % hodnoty). Ochotu klubu násobí `loanBuyK`: dobrá cena ji zvýší, povinný přestup ještě víc, nízká cena ji sníží.
- **Nabídky:** kluby nabízejí svoje hráče s opcí asi ve 30 % a s povinným přestupem asi v 10 %. U našich hráčů je to asi 30 % a 12 %.
- **Opce u nás:** dá se uplatnit kdykoli v Trh → Přestupy (sekce Hráči u nás na hostování), jde to i při zavřeném okně. Na konci sezóny přijde zpráva s tlačítky (`loanBuyReminders`, `respondLoanBuy`). Bez uplatnění se hráč vrátí. Povinný přestup proběhne v `returnLoans` přes `exerciseLoanBuy(g, pid, true)`.
- **Naši hráči jinde:** při povinném přestupu nebo opci je klub koupí (opci uplatní, když hráč hrál aspoň 8 zápasů se známkou ≥ 6,7, jinak jen výjimečně). Peníze přijdou v `returnLoansOut`.
- Test: `tests/loanbuy.mjs`. Testy `loans` a `negotiation` občas náhodně selžou i bez těchto změn.

## Kolo 48: Vypínač zvuků a hra o volný míč po střele
- **Zvuky:** v Nastavení je volba Zapnuté/Vypnuté (`soundPref` z `src/match/audio.js`, klíč `fm-match-sound`). Změna pošle událost `fm-sound` a 3D přenos ji převezme i během zápasu.
- **Volný míč po střele** (tyč, vyražení, dorážka): `looseBall` v `src/match/sim/shape.js`. Platí 8 s po střele (`W.shotT` z `releaseShot`), dokud míč nikdo nemá. Míč dobíhají dva nejbližší z každého týmu. Útočící tým se jen dotáhne na 1,9 m, protože o míči dál rozhoduje plánovač (beat `collect`). Útočníci a záložníci u vápna dotahují na dorážku, bránící tým se stahuje mezi míč a branku a ostatní běží aspoň v klusu.
- `tools/sim_check.mjs` nově měří volný míč: u míče je teď v průměru 7 hráčů místo 5. Nesoulad držení, ofsajd a daleká střela, které hlásí kontrola na 24 zápasech, jsou stejné i bez této změny.

## Kolo 49: Pomalejší růst hráčů
- Hráč rostl ze tří zdrojů zároveň: týdenní trénink (`trainPlayer`), pokrok za zápasy (`developmentTick`) a letní skok (`seasonGrowth` / `youthGrowth`). U velkého talentu se to sčítalo: 18 let, 68, potenciál 92, Práce s mládeží a vysoká intenzita dávalo +22 za sezónu.
- Trénink dospělého kádru má `0.032` místo `0.045` a strop zohlednění potenciálu 1,2 místo 1,6. Akademie se nemění.
- Letní skok: základ do 19 let 1,2–4, do 21 let 0,8–3,2, do 24 let 0,3–2, strop zohlednění potenciálu 1,1. Bonus za Práci s mládeží je ×1,25 + 0,3 (dřív ×1,4 + 0,4).
- Strop růstu během sezóny (bez letního skoku): `seasonGrowCap` do 19 let 6, do 21 let 5, do 24 let 3, starší 1. Hlídá ho `seasonRoom(g, p)`, start sezóny je v `p.ss`.
- Výsledek: medián do 19 let +3 až +5 za sezónu, nejlepší talent +8 (dřív +22). Měří to `tests/growth.mjs`. `tests/climb.mjs` počítá i rozpracovaný bod tréninku (`tp`).

## Před komerčním vydáním (prosinec 2026)
- České amatérské kluby (3. liga a níž) mají vymyšlené názvy: zkratka (TJ/SK/FK…) a jen obec, bez značek jako Sokol, Slavoj či sponzorů. Pražské kluby bez čtvrti dostaly smyšlenou čtvrť. ID klubů zůstala, takže rozehrané kariéry fungují. Skutečné názvy jsou jen v osobním balíčku (`tools/names_pack.mjs`). Soutěže ČFL a MSFL jsou teď „3. liga – sk. A/B/C“. Generuje `tools/make_commercial.mjs`.
- V textech hry už není „UEFA“ (evropské poháry).
- Písma Barlow a Barlow Condensed jsou z npm `@fontsource` (import v `src/main.jsx`), ne z Google Fonts.
- Hlavní menu a Nastavení mají odkazy Nahlásit chybu, Ochrana osobních údajů a Podmínky použití. V Nastavení je u přihlášeného i Smazat účet. Texty jsou v `LEGAL`, provozovatel a e-mail podpory jsou zatím „[doplnit]“. Hlášení se ukládají do Supabase tabulky `bug_reports`, a když to nejde, zkopírují se do schránky. Smazání účtu odstraní soubory v úložišti a zavolá `delete_my_account()`. SQL je v `docs/supabase.md`.

## Oslavy titulu a postupu
- `clinchState(g, add)` po každém kole zjistí, jestli je titul (1. místo) nebo postup už jistý. Soupeřům počítá výhry ve všech zbývajících zápasech. `add` jsou body z právě dohraného zápasu, který ještě není v tabulce; soupeři pak mají to kolo k dobru. Na konci sezóny rozhoduje pořadí. `clinchNew` pouští oslavu jen jednou (postup se může ještě vylepšit na titul).
- `advanceRound` uloží `g.celebr` (druh, soutěž, kolo, body, V-R-P, skóre) a pošle zprávu do schránky.
- Zápas: když zápas titul nebo postup rozhodl, 3D přenos po hvizdu spustí oslavu (`sim.party(side)`): hráči se seběhnou do hloučku u středového kruhu a slaví, kamera kolem nich krouží a fanoušci jásají. Nad hřištěm je pruh „MISTŘI!“/„POSTUP!“ v barvách klubu a konfety (i ve 2D). Souhrn zápasu počká 9 s.
- Po zápase naskočí oslavná obrazovka (`CelebrationScreen`, jednou, `celebr.seen`). Na Přehledu zůstává do konce sezóny banner a v Historii kariéry jsou mistrovské a postupové sezóny zvýrazněné.
- Test: `tests/celebrate.mjs`.
- Trofej na hřišti (prosinec 2026): `partyOf(g, m)` určí druh oslavy po zápase: ligový titul nebo postup (jako dřív přes `clinchState`), vyhrané finále Národního poháru (`xkind 'mol'`, id končí `-F`), evropského poháru (`xkind 'cup'`, id končí `-f0`, soutěž `g.cups.user.comp`) a přípravného turnaje (`xkind 'pre'`, id končí `-f`), i na penalty (`m.so.w`).
- Podle úrovně se liší trofej i efekty (`src/match/render/trophy.js`, vlastní smyšlené tvary, žádné kopie skutečných trofejí): okres a turnaj = malý pohárek na skládacím stolku a pár konfet, kraj = větší stříbrný s oušky, 2. a 3. liga = stříbrný pohár se stuhami v barvách klubu na podstavci, 1. liga = velká trofej s víkem, konfety a plameny, Národní pohár = zlatý pohár s velkými uchy, Evropa = velký stříbrný pohár (Pohár mistrů s obřími uchy), konfety, plameny a ohňostroj nad stadionem. Postup bez titulu trofej nemá.
- Průběh (`sim.js` startParty/partyTick): hlouček ~4 s, pak kapitán (nejvyšší vůdcovství a věk) dojde ke stolku, tým se postaví do oblouku za něj a kapitán trofej opakovaně zvedá nad hlavu (klip `lift`, trofej mezi dlaněmi přes `handsMid`). Poražení odcházejí na druhou stranu. Kamera se přepne zepředu na kapitána. Pruh nahoře píše „MISTŘI!“, „VÍTĚZ POHÁRU!“, „ŠAMPIONI EVROPY!“, „VÍTĚZ TURNAJE!“.
- Test: `tests/trophy.mjs`.

## Pestřejší zápas a sociální sítě (prosinec 2026)
- Engine (`resolveShot`) dává akcím podobu v `extra.how`, šance na gól ani počet gólů se nemění: gól jako dorážka, lob, volej po centru, od tyče dovnitř, chyba brankáře. Ze zákroků je občas záchrana obránce na čáře (`how: 'cara'`, `c` = obránce), z tyčí břevno, z neproměněných šancí neuznaný gól (`miss` s `how: 'nogoal'`, `why` ofsajd/faul/ruka; asi 1 za 9 zápasů, dřív bylo 1 za 2 a to bylo moc).
- 3D přenos (`sim/planner.js`): dorážka = dvě střely (první vyrazí brankář před sebe, míč smí převzít jen střelec), lob pomalejší vysoký míč, volej kopem místo hlavičky, záchrana na čáře (obránce se stáhne na čáru a míč odkopne), neuznaný gól = míč v síti, pruh GÓL NEUZNÁN a odkop od branky. `tools/sim_check.mjs` to bere v úvahu, `--dump m8t4` vypíše záznam minuty.
- Sociální sítě (`socialAfterMatch`, `socialDaily`): spor o rozhodčího, omluva vyloučeného, hráč zápasu podle fanoušků, posměšky po debaklu, čisté konto, série výher a proher, milníky (50/100/150 zápasů za klub, 10/20/30 gólů, debut mladíka), sucho útočníka (5 zápasů), pozvánka na derby a šlágr, hateři (nový druh příspěvku `hater`), konec přestupního okna, anketa hráč měsíce (morálka) a trenér měsíce v soutěži (nejvíc bodů za měsíc, aspoň 6; když je to náš trenér, zpráva, vedení a reputace). Test `tests/socialmore.mjs`.
- Živá známka v zápase: engine spočítá minutu dřív, než ji přenos přehraje, a tak se známka (např. po neproměněné penaltě) měnila předem. `rate()` teď zapisuje změny do `m.rtLog` ([id, změna, tick]) a výchozí známku do `e.rt0`. Obrazovka zápasu nastaví `RT_VIEW` podle přenosu (`hud.tk`, `hud.idle`) a `ratingOf` skládá známku jen ze změn dohraných minut. Po konci zápasu, o poločase a bez přenosu platí skutečná známka. Test `tests/ratings.mjs`.

## Trh: záložka Jednání a filtry hledání (prosinec 2026)
- Rozjednané přestupy (`NegotiationsSection`) už nejsou v Hledat hráče ani na Přestupovém trhu. Mají vlastní podzáložku Jednání s počtem otevřených jednání (`BID_OPEN`). Ukazuje všechna otevřená jednání a pod nimi posledních 8 ukončených (zašedle), odtud se pokračuje (Pokračovat, Jednat s hráčem, Nová nabídka, Přijmout protinávrh, Ukončit). Na Přestupovém trhu je při otevřených jednáních jen odkaz do Jednání.
- Hledat hráče (`PlayerSearchPanel`): filtry jsou v jednom objektu (`SEARCH_F0`) a tlačítko Vynulovat filtry je vrátí. Nové filtry: věk od–do, PA od (horní hranice `paEstimate`), hodnota do, plat do (`SEARCH_VAL`, `SEARCH_WAGE`), konec smlouvy (letos, do roka, do 2 let, bez smlouvy), zájem hráče (má zájem, bez odmítnutých, nezjištěno; podle `seenInterest`), Odkud: jen volní hráči / jen na hostování. Přibyl sloupec PA a řazení podle PA a Nejlevnější.
- Smlouva u hráčů profesionálních klubů ze stínové databáze (bez `p.ce`) se ukazuje a filtruje podle `ceOf`, dřív tam stálo „amatér“.
- Filtry Hledat hráče: hodnota jde nově od 5 tis. (5, 10, 25, 50 tis.), plat od 100 týdně (100, 250, 500, 1 000), kvůli amatérským soutěžím.
- Individuální zaměření brankáře (`indFocusKeys`): brankář má vlastní nabídku Chytání a reflexy (ant, dec), Výběhy a vzdušné souboje (hea, str), Rozehrávka (pas, fir) a Mentální sílu, hráč v poli ji nevidí. Staré polní zaměření u brankáře (třeba Zakončení) se bere jako Bez zaměření.

## Kariéra hráče, víc jmen, hostování (prosinec 2026)
- Herní kariéra hráče: `p.car` = řádky [sezóna, klub, zápasy, góly, asistence, součet známek, počet známek], nejvýš 30. `careerTick` na začátku `advanceRound` pozná přestup (hráč je v jiném klubu než `p.cc`) a uzavře úsek ve starém klubu podle rozdílu od `p.c0`. `careerClose` na začátku `startNewSeason` (před vrácením hostování) zapíše řádek za sezónu. V detailu hráče je panel Kariéra s rozehranou sezónou a součtem. Starší uložené hry mají kariéru až od chvíle, kdy se tohle objevilo. Test `tests/career.mjs`.
- Generovaná česká jména: 123 křestních a 387 příjmení (dřív 45 a 80), aby se v kádrech tolik neopakovala.
- Hráč na hostování (`p.loan`) nejde dát na přestupovou listinu: v detailu chybí tlačítko a `toggleListed` to odmítne. Rozhovory s hráčem ho na listinu taky nedají.

## Kolo 50: Volní hráči, nabídky agentů, hráči A-týmu i za B-tým, porovnání hráčů, oprava Liberce
- **Volní hráči:** `freeAgentTick` (každé pondělí, i mimo okno). Doplní nabídku na zhruba 24 volných hráčů naší úrovně (`topUpFreeAgents`, `FA_MIN`). Hráči volní aspoň 10 dní podepisují v AI klubech podle síly a místa na pozici, nejvýš 8 za týden. Kdo je volný přes 150 dní (od 34 let přes 60 dní), odchází z nabídky. Náš bývalý hráč nebo hráč ze složky Zájem pošle zprávu, kam podepsal. `faSince` = od kdy je hráč volný.
- **Agenti:** `agentOfferTick` asi v 28 % týdnů nabídne volného hráče, který by kádru pomohl (víc na slabých pozicích). Nepošle nic, když už čeká jiná nabídka nebo je kádr plný. Zpráva nese `m.agentOffer = { pid, status }`. `respondAgentOffer` otevře jednací místnost (`marketEntryFor` + `talkOpen`), UI je `AgentOfferView` a `TalkRoom` v App (`agentTalk`). Test `tests/freeagents.mjs`.
- **Hráči A-týmu i za B-tým:** tlačítko „I za B“ v A-tým a rezerva (`toggleDual`, `p.dual`, nejvýš `DUAL_MAX` = 5). Hráč zůstává v A-týmu i v sestavě. Při kole soutěže B-týmu ho `withDual` dočasně přidá do kádru béčka, pokud je zdravý, bez trestu a má kondici aspoň `DUAL_FIT` = 65. `dualPlace` ho postaví do základu místo nejslabšího na jeho pozici. Zápasy, góly a únava se mu počítají za B. Test `tests/dual.mjs`.
- **Porovnání hráčů:** v profilu hráče je tlačítko Porovnat (`CompareButton`). Dole se objeví lišta (`CompareTray`, nejvýš 3 hráči) a tabulka `CompareModal`, kde je nejlepší hodnota v řádku zvýrazněná. Stav je v modulu (`CMP`) a přežije zavření profilu.
- Nově přidaní hráči z `ADDED_PLAYERS` hned dostanou jména z nahraného balíčku (`packRenameGame`). Liberec zůstává podle dat. Gabriela, Knapíka, Lexu a Drakpeho chtěl uživatel jen ve své rozehrané hře, ne v datech.

## Kolo 51: Skauting na přesnou pozici
- Pole Pozice v zadání skauta má skupiny podle řady: „Všichni obránci“ a pod tím přesné pozice (střední, levý, pravý obránce, wingbacky, DZ, SZ, OZ, křídla, útočník).
- Zadání si pamatuje `t.pk` (klíč z `PK_LABEL`) a k tomu `t.pos = PK_CAT[pk]`. Hledání v klubech filtruje podle `natKey(p) === t.pk`, takže najde i křídla vedená jako útočníci. `scoutEntryOk` kontroluje totéž. Vygenerovaný hráč dostane `np = pk` a u levé nebo pravé strany odpovídající nohu.
- Test `tests/scoutpos.mjs`.
- Zkratky pozic ve výběru skauta („LO – Levý obránce“).

## Kolo 52: Úpravy hráčů jiných klubů, hledání v porovnání
- Tlačítko „Upravit v editoru“ chybělo v profilech otevřených z trhu (Hledat hráče, Zájem, nabídky) a z detailu klubu, protože tam `PlayerModal` nedostával `game`. Teď ho dostává všude.
- Hráč klubu, jehož soupiska je jen ve stínové databázi, se při otevření editoru načte do hry (`editorAdopt` → `adoptShadow`), aby se úpravy uložily. `findAnyPlayer` najde i volné hráče (`where: 'F'`).
- Lišta porovnání má pole „Přidat hráče podle jména…“ (`cmpSearch`: vlastní kádr, B-tým, `searchPool`), nejvýš 8 výsledků.
- Test `tests/editother.mjs`.

## Kolo 53: Poskytnout hráče na zápas jiného týmu
- V profilu vlastního hráče (Akce) je „Poskytnout na zápas“: výběr týmu (B-tým, kategorie mládeže) a minut (celý zápas, poločas, vlastní počet od 10 minut). Uloží se `p.lend = { to, min }`.
- Hráč nastoupí v příštím zápase toho týmu a pak se `lend` zruší. Do mládeže smí jen hráč do věkové hranice (U21 bez omezení) a ne do mladší kategorie, než ve které je. Nejvýš 5 hráčů na jeden zápas (`LEND_MAX`).
- B-tým: hráči jdou přes `withDual`/`dualPlace` (`inB`). Únava, přírůstek zápasové kondice, šance na zranění i gól se násobí `lendShare = min / délka zápasu`. Podrobně simulovaný zápas B-týmu se dorovná ve `withDual` (fitness a kondice podle minut).
- Mládež: `youthGuests` = staří hosté U21 (`academy.guests`) + poskytnutí hráči. Starý přepínač U21 v profilu zůstal jen pro zrušení dřívější nominace.
- Zpráva po zápase vypíše minuty a zápasovou kondici. V seznamu kádru je štítek „za B 45′“.
- Test `tests/lend.mjs`.

## Kolo 54: Rozmanitější góly (patička, nůžky, rybička…)
- Nové druhy gólu v `HOW_GOAL_T`: nůžky, rybička (hlavička v letu), patička, zakroucená k tyči, jesličky, šibenice. Losuje se podle situace (center: volej/nůžky/rybička; střela z dálky: tyč/šibenice/zakroucená; ze hry: dorážka, lob, patička, zakroucená, jesličky…).
- Přenos: `planner.js` volí cíl a rychlost střely podle `how` (šibenice horní roh, jesličky nízko středem, patička pomalá zezadu, zakroucená s `curl`). Nové pózy `heel`, `bicycle`, `diveHeader` ve `footballClips.js`, hráč se při patičce a nůžkách otočí zády k bráně (`sim.js`). V laboratoři (`?lab=1`) jsou tlačítka patička/nůžky/rybička.

## Kolo 55: Brankář do vápna při prohrávání
- Při vlastním rohu nebo přímém kopu (ne penaltě), když prohráváme, má dialog standardky přepínač „Brankář do vápna“ (`gkUp: true` v rozhodnutí). Platí i při remíze (např. když jde o postup).
- Engine (`resolveSetPiece`): brankář je mezi kandidáty na hlavičku a ve 20 % je střelcem („GÓL BRANKÁŘE!“). Když standardka nevyjde, soupeř ve 26–42 % vyrazí do brejku (`gkUpCounter`): 28 % střela z vlastní půlky (gól `pulka` nebo mimo), jinak ho podle rychlosti může dostihnout náš obránce, jinak gól do prázdné (`prazdna`).
- Přenos: `W.gkUp` posune brankáře do vápna soupeře (`shape.js`), po ztrátě míče běží zpět jen 0,7 rychlosti, takže brána zůstane prázdná. Střela na prázdnou bránu bez zákroku jen u brankáře, který šel dopředu (`gkGone`).
- `tools/sim_check.mjs --gkup` hraje s prohrávajícím uživatelem. Kontrola minuty bere poslední výsledek (po standardce může v téže minutě přijít brejk). Test `tests/gkup.mjs`.
- Známé starší chyby sim_check (i bez těchto změn): ojedinělá střela z vlastní poloviny po ztrátě a znovuzisku míče (seed 11), rychlost střely 32,6 m/s, teleport při střídání.

## Kolo 56: Reálná výška dětí a růst
- `p.h` je výška v dospělosti. Zobrazuje se `heightNow(p)`: průměrná křivka chlapců (`GROW_CM`, 7 let ~126 cm, 13 let ~160 cm, 20 let = dospělost) posunutá tempem dospívání hráče (`growTempo` ze seedu, ±2,5 roku, nejvíc v pubertě). Kdo dospívá dřív, je ve 13 vyšší než vrstevníci, dorovná se to kolem 18–19 let.
- Atributy (`playerAttrs`) berou `heightEff`: u mladých výšku vůči vrstevníkům, takže malé dítě nemá zničené hlavičky a dřív vyrostlý kluk je v soubojích silnější.
- Zápas (3D postava, hlavičky) dostává aktuální výšku. Editor zadává aktuální výšku a přepočte ji na dospělou (`adultFromNow`), u hráčů do 18 let od 100 cm.
- Test `tests/height.mjs`.

## Kolo 57: Sezóna v číslech a MVP sezóny
- `endSeason` vybere MVP sezóny (`mvpScore`: průměrná známka vážená odehranými zápasy, góly, asistence, minus červené), uloží ho do `history[].mvp`, přidá mu morálku a pošle zprávu (i s nejlepším mladým hráčem do 21 let).
- `seasonReview(g)` spočítá lídry týmu (góly, asistence, G+A, známka od 30 % zápasů, zápasy, karty), tabulku hráčů s pořadím v lize, nejlepší hráče ligy (`leaguePlayers`, i ze stínové databáze) a srovnání týmu s ligou (`TEAM_CMP` z `leagueStatRanks`: hodnota, průměr ligy, pořadí).
- Okno `SeasonReview` (záložky Náš tým a Srovnání s ligou) se otevře tlačítkem „Sezóna v číslech“ na Přehledu i tlačítkem Nová sezóna v doku. Novou sezónu zahájí až tlačítko v okně.
- Klub má kartu Historie (`ClubHistory`): souhrn (tituly, postupy, vyhrané poháry, nejlepší umístění) a tabulka sezón (klub, soutěž, místo s postupem/sestupem, body, V-R-P, skóre, národní pohár z `molHist`, Evropa z `cupHist`, MVP a nejlepší střelec `history[].top`). Starý malý seznam „Historie kariéry“ nahradila.
- Test `tests/seasonreview.mjs`.

## Oprava: střelci před začátkem sezóny
- Volní hráči si nesli sezónní statistiky (góly, zápasy, známky) do další sezóny. Když je v létě někdo podepsal, byli v tabulce střelců ještě před 1. kolem a mohli vyhrát i krále střelců. `contractsSeasonEnd` je teď nuluje (`clearSeasonStats`).
- `ensureStatFix` opraví starší uložené hry jednou za sezónu: před 1. kolem vynuluje všechny statistiky, později hráče s víc zápasy, než kolik se mohlo odehrát (kolo + 10).

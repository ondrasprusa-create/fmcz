#!/bin/sh
# Sestaví herní engine pro testy v Node (bez UI): tests/engine.mjs
set -e
cd "$(dirname "$0")/.."
{ cat fotbalovy-manazer.jsx; echo; echo 'export { clubNation, EURO_SQUADS, WORLD_STARS, CLUB_LIST, EURO_LIST, playerInterest, persuadePlayer, askingPrice, enterTerms, buildShadow, shadowSquad, SHADOW, shadowKey, materializeClub, allNames, watchLeague, searchPool, marketEntryFor, topScorers, isTracked, makeBid, bidTick, answerBid, negotiateTerms, termsDemand, setListing, maybeOffer, bidsOf, advanceDays, respondTalk, negotiateContract, userContractSquad, proClub, perfScore, createGame, advanceRound, euroDue, euroFixture, advanceEuro, createMatch, simulateToEnd, cupsTick, dueExtra, startNewSeason, endSeason, CLUB_BY_ID, LEAGUE_BY_ID, LEAGUE_DEFS, INITIAL_LEAGUES, REAL_SQUADS, RESERVE_PARENT, userLeague, roundsOf, computeTable, ensureV10, CZ_KIDS, ensureYouthV2, openYouthCat, youthOpenInfo, watchPlayer, seenInterest, scoutTick, ensureScouting, ensureAddedPlayers, ensureSocial, fanK, clubPost, replyPost, clubPostInfo, talkOpen, talkOffer, talkInsist, talkTerms, talkLeave, talkSwapValue, talkWageNeed, TALK_PERSONA, transferWindow, MIN_SQUAD, setPack, packRenameGame };'; } > .engine-src.jsx
npx esbuild .engine-src.jsx --bundle --format=esm --platform=node --jsx=automatic --loader:.jsx=jsx --external:three --outfile=tests/engine.mjs --log-level=error
rm .engine-src.jsx

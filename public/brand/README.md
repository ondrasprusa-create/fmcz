# Pro postup! – logo, znak, ikony a favicony

Barvy: podklad `#0b1020`, znak `#eef1fb`, akcent (barva klubu) `#dc2626`.

## Obsah

| Soubor | K čemu |
|---|---|
| `svg/logo-barevne.svg` | plné logo na tmavém podkladu (hlavní menu, úvodní obrazovka) |
| `svg/logo-barevne-pruhledne.svg` | plné logo bez podkladu |
| `svg/logo-bile.svg`, `svg/logo-bile-pruhledne.svg` | jednobarevná bílá verze |
| `svg/logo-tmave.svg`, `svg/logo-tmave-pruhledne.svg` | tmavá verze na světlý podklad |
| `svg/logo-tmave-akcent-pruhledne.svg` | tmavá verze s červeným akcentem |
| `svg/akcenty/logo-*.svg` | ukázky loga v jiných barvách klubu |
| `png/logo-*.png` | totéž jako PNG, šířka 2400 px |
| `png/og-obrazek-1200x630.png` | náhled při sdílení odkazu (Facebook, Messenger, Discord) |
| `favicon.ico` | favicona pro starší prohlížeče (16, 32, 48 px) |
| `svg/favicon.svg` | favicona pro moderní prohlížeče |
| `png/favicon-16/32/48.png` | favicony jako PNG |
| `png/apple-touch-icon.png` | ikona na plochu iPhonu (180 px) |
| `png/ikona-192.png`, `png/ikona-512.png` | ikony aplikace (PWA) |
| `png/ikona-maskable-192/512.png` | ikony pro Android s bezpečným okrajem |
| `png/ikona-1024.png` | velká ikona (obchody s aplikacemi, náhledy) |
| `png/znak-barevny-pruhledny.png` | znak bez podkladu |
| `svg/znak-barevny.svg` | znak bez podkladu, do UI hry |
| `svg/znak-bily.svg`, `svg/znak-tmavy.svg`, `svg/znak-tmavy-akcent.svg` | jednobarevné verze |
| `svg/ikona-aplikace.svg`, `svg/ikona-aplikace-bila.svg` | čtvercová ikona s podkladem |
| `svg/akcenty/` | ukázky ikony v jiných barvách klubu |

## Do `<head>` hry

```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/svg/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/png/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0b1020">
```

## manifest.webmanifest

```json
{
  "name": "Pro postup! – fotbalový manažer",
  "short_name": "Pro postup!",
  "background_color": "#0b1020",
  "theme_color": "#0b1020",
  "display": "standalone",
  "icons": [
    { "src": "/png/ikona-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/png/ikona-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/png/ikona-maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable" },
    { "src": "/png/ikona-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

## Barva klubu

Akcent je v SVG jako `fill="#dc2626"`: ve znaku na pruhu, v plném logu na pruhu a na vykřičníku.
Text je převedený na křivky (Barlow Condensed, licence OFL), takže SVG nepotřebují nainstalované písmo.
Pro přebarvení podle klubu stačí v SVG vyměnit `#dc2626` za barvu klubu, například v Reactu:

```js
const svg = logoSvg.replaceAll('#dc2626', klub.barva);
```

import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
// písma z vlastního serveru (ne Google Fonts – kvůli GDPR)
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/600-italic.css';
import '@fontsource/barlow-condensed/700-italic.css';
import '@fontsource/barlow-condensed/800-italic.css';
import './index.css';
import App from '../fotbalovy-manazer.jsx';

// ?lab=1 – vývojová stránka postav nového 3D přenosu
const isLab = /[?&]lab=1\b/.test(window.location.search);
const CharacterLab = isLab ? lazy(() => import('./match/dev/CharacterLab.jsx')) : null;
// ?venue=1 – náhled vesnických a menších hřišť
const isVenue = /[?&]venue=1\b/.test(window.location.search);
const VenueLab = isVenue ? lazy(() => import('./match/dev/VenueLab.jsx')) : null;
createRoot(document.getElementById('root')).render(isLab ? <Suspense fallback={null}><CharacterLab /></Suspense> : isVenue ? <Suspense fallback={null}><VenueLab /></Suspense> : <App />);

import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from '../fotbalovy-manazer.jsx';

// ?lab=1 – vývojová stránka postav nového 3D přenosu
const isLab = /[?&]lab=1\b/.test(window.location.search);
const CharacterLab = isLab ? lazy(() => import('./match/dev/CharacterLab.jsx')) : null;
createRoot(document.getElementById('root')).render(isLab ? <Suspense fallback={null}><CharacterLab /></Suspense> : <App />);

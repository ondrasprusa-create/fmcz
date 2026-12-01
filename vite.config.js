import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const PERSONAL = path.resolve('data/realita/world-osobni.js');
// Při vývoji (npm run dev) se použijí skutečná data, pokud je máš u sebe; komerční build (npm run build) vždy jen src/data/world.js.
const personalData = (command) => ({
  name: 'osobni-data',
  enforce: 'pre',
  resolveId(src) { return command === 'serve' && src.endsWith('src/data/world.js') && fs.existsSync(PERSONAL) ? PERSONAL : null; },
});

export default defineConfig(({ command }) => ({
  plugins: [personalData(command), react()],
  server: { port: 5173 },
  optimizeDeps: { include: ['three'] },
  build: { chunkSizeWarningLimit: 4000 },
}));

/* Serves the specimens with mistri's own React components and stylesheets. Nothing of mistri is copied here: every
   bare import a specimen makes is answered from the mistri checkout named by MISTRI_DIR. */
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const RAKT = resolve(HERE, '..');
export const MISTRI = resolve(process.env.MISTRI_DIR ?? resolve(RAKT, '../rbaljinder/mistri'));
if (!existsSync(`${MISTRI}/packages/ui/src`)) throw new Error(`No mistri checkout at ${MISTRI}. Set MISTRI_DIR.`);

const react = (await import(pathToFileURL(`${MISTRI}/node_modules/@vitejs/plugin-react/dist/index.js`).href)).default;

const fromMistri = {
  name: 'rakt:from-mistri',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (source === '@mistriwork/mistri/app' || source === '@mistriwork/mistri') return resolve(HERE, 'lib/app.ts');
    if (source.startsWith('mistri/')) return resolve(MISTRI, source.slice(7));
    if (!importer?.startsWith(RAKT) || /^[./\0]/.test(source) || source.startsWith('virtual:') || source.startsWith('/@')) return null;
    return this.resolve(source, `${MISTRI}/index.js`, { ...options, skipSelf: true });
  },
};
const jsMayBeTs = {
  name: 'rakt:js-may-be-ts',
  enforce: 'pre',
  resolveId(source, importer) {
    if (!importer || !source.startsWith('.') || !source.endsWith('.js')) return null;
    const asJs = resolve(dirname(importer.split('?')[0]), source);
    if (existsSync(asJs)) return null;
    for (const ext of ['.ts', '.tsx']) if (existsSync(asJs.slice(0, -3) + ext)) return asJs.slice(0, -3) + ext;
    return null;
  },
};

export default {
  root: HERE,
  configFile: false,
  cacheDir: process.env.RAKT_VITE_CACHE ?? `${RAKT}/.artifacts/vite`,
  plugins: [fromMistri, jsMayBeTs, react()],
  resolve: { dedupe: ['react', 'react-dom'] },
  server: { fs: { allow: [RAKT, MISTRI] }, hmr: false, watch: null },
  optimizeDeps: { include: [], noDiscovery: false },
  logLevel: 'warn',
};

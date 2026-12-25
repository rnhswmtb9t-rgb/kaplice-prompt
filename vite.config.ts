import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// Po sestavení doplní do sw.js seznam souborů, které si má telefon uložit pro hraní bez internetu.
const offline = (): Plugin => ({
  name: 'offline', apply: 'build',
  closeBundle() {
    const soubory = (readdirSync('dist', { recursive: true, withFileTypes: true }))
      .filter((s) => s.isFile() && s.name !== 'sw.js').map((s) => `${s.parentPath}/${s.name}`.replaceAll('\\', '/').replace(/^.*?dist\//, './'));
    const otisk = createHash('sha1'); for (const s of soubory) otisk.update(readFileSync(`dist/${s}`));
    writeFileSync('dist/sw.js', readFileSync('public/sw.js', 'utf8').replace('/*SOUBORY*/', JSON.stringify(['./', ...soubory]).slice(1, -1)).replace('VERZE', otisk.digest('hex').slice(0, 10)));
  },
});
// base './' = hra funguje v jakékoliv složce webu, i po přejmenování repozitáře.
export default defineConfig({ base: './', assetsInclude: ['**/*.mapa'], plugins: [offline()], build: { target: 'es2022', chunkSizeWarningLimit: 6000 } });

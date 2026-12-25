import { defineConfig } from 'vite';
// base './' = hra funguje v jakékoliv složce webu, i po přejmenování repozitáře.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 4000 } });

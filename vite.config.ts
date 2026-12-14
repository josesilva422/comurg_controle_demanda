import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// No build, o app é publicado no GitHub Pages em /comurg_controle_demanda/.
// Em desenvolvimento (npm run dev) continua na raiz; npm run preview usa o mesmo caminho do Pages.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/comurg_controle_demanda/' : '/',
  plugins: [react(), tailwindcss()],
}))

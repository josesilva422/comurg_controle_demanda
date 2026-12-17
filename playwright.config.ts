import { defineConfig, devices } from '@playwright/test'

/**
 * Testes de ponta a ponta (E2E) da Esteira PDSS.
 * Rodam contra a versão compilada, servida no mesmo subendereço do GitHub Pages.
 * Uso: npm run teste:e2e
 */
const BASE = 'http://localhost:4174/comurg_controle_demanda/'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: BASE,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } }, testIgnore: /celular/ },
    { name: 'celular', use: { ...devices['Pixel 7'] }, testMatch: /celular/ },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4174 --strictPort',
    url: BASE,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})

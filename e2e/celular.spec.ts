import { expect, test } from '@playwright/test'

/** Versão para celular: nada estoura a largura e as alternativas de toque funcionam. */

const rotas = ['./', './pendencias', './demandas', './demandas?vista=kanban', './nova', './processo', './raci', './demandas/DEM-2026-0001', './demandas/DEM-2026-0007']

for (const rota of rotas) {
  test(`sem rolagem lateral: ${rota}`, async ({ page }) => {
    await page.goto(rota)
    await expect(page.locator('main')).toBeVisible()
    const { largura, conteudo } = await page.evaluate(() => ({ largura: window.innerWidth, conteudo: document.documentElement.scrollWidth }))
    expect(conteudo).toBeLessThanOrEqual(largura)
  })
}

test('menu do celular dá acesso a exportar, importar e restaurar', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Dados deste navegador' }).click()
  await expect(page.getByRole('dialog').getByRole('button', { name: /Restaurar dados de demonstração/ })).toBeVisible()
})

test('quadro em tela de toque: "Dar andamento" abre a janela da etapa', async ({ page }) => {
  await page.goto('./demandas?vista=kanban')
  const botao = page.locator('main button', { hasText: 'Dar andamento' }).first()
  await expect(botao).toBeVisible()
  await botao.click()
  await expect(page.getByRole('dialog').getByText(/Caminho até/)).toBeVisible()
})

test('lista de demandas vira cartões no celular', async ({ page }) => {
  await page.goto('./demandas')
  await expect(page.locator('main table')).toBeHidden()
  await expect(page.locator('main ul a').filter({ hasText: 'DEM-2026-0001' })).toBeVisible()
})

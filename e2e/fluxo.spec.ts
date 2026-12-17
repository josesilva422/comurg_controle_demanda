import { expect, test, type Page } from '@playwright/test'

/**
 * Fluxos principais da Esteira PDSS, de ponta a ponta, no navegador.
 * Cada teste abre um navegador limpo: os dados de demonstração são carregados do zero.
 */

const verComo = (page: Page, pessoa: string) => page.locator('header select').selectOption(pessoa)
const dialogo = (page: Page) => page.getByRole('dialog')
const coluna = (page: Page, fase: string) => page.locator('main .grid-flow-col > div').filter({ hasText: fase })

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Painel' })).toBeVisible()
})

test('Painel abre na visão do perfil', async ({ page }) => {
  await expect(page.getByRole('button', { name: /Todas/ })).toHaveAttribute('aria-pressed', 'true')
  await verComo(page, 'yuri')
  await expect(page.getByRole('button', { name: /Minhas demandas/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(/Demandas em que .*Yuri.* atua/)).toBeVisible()
})

test('Aprovar uma etapa pela lista de pendências libera a próxima', async ({ page }) => {
  await page.getByRole('link', { name: 'Minhas pendências' }).first().click()
  await page.getByRole('link', { name: /PDSS-08 · Plano e registro de testes/ }).click()
  await page.getByRole('button', { name: 'Aprovado' }).click()
  await expect(page.getByText('Etapa aprovada.')).toBeVisible()
  await page.goto('./demandas/DEM-2026-0001')
  await expect(page.getByText('PDSS-09 · Homologação e aceite funcional').first()).toBeVisible()
})

test('Segregação: quem desenvolveu não aprova o próprio registro', async ({ page }) => {
  await page.goto('./demandas/DEM-2026-0003')
  await page.getByRole('link', { name: /PDSS-03·06·07·08/ }).last().click()
  await expect(page.getByText('Segregação de funções:')).toBeVisible()
  await expect(page.getByText(/passou de Vitor para/)).toBeVisible()
})

test('Etapa 10 não pode ser marcada como "Não aplicável"', async ({ page }) => {
  await page.goto('./demandas/DEM-2026-0002')
  await page.getByRole('link', { name: /etapa atual/ }).click()
  await expect(page.getByRole('heading', { name: /PDSS-10/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Não aplicável' })).toBeDisabled()
  await expect(page.getByText(/etapa obrigatória — não pode ser dispensada/)).toBeVisible()
})

test('Enviar com campos vazios pede confirmação', async ({ page }) => {
  await verComo(page, 'rodrigo')
  await page.goto('./demandas/DEM-2026-0004')
  await page.getByRole('link', { name: /etapa atual/ }).click()
  await expect(page.getByText(/Devolvida por Vitor/)).toBeVisible()
  await page.getByLabel('Escopo e exclusões').fill('')
  await page.getByRole('button', { name: 'Enviar para aprovação' }).click()
  await expect(dialogo(page).getByText('Enviar com campos vazios?')).toBeVisible()
  await dialogo(page).getByRole('button', { name: 'Enviar assim mesmo' }).click()
  await expect(page.getByText('Etapa enviada para aprovação.')).toBeVisible()
})

async function preencherDadosBasicos(page: Page) {
  await page.goto('./nova')
  await page.getByPlaceholder('Ex.: Incluir filtro por período no relatório de ordens de serviço').fill('Exportar relatório para Excel')
  await page.getByPlaceholder('Ex.: Portal de Serviços').fill('Portal de Serviços')
  await page.getByPlaceholder('Ex.: Assessoria de Comunicação').fill('Diretoria Operacional')
  await page.locator('main textarea').fill('A equipe copia os dados manualmente.')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByText(/Os números de cada tipo são o/)).toBeVisible()
}

test('Nova demanda com tipo próprio pontual é registrada', async ({ page }) => {
  await preencherDadosBasicos(page)
  await page.getByRole('button', { name: /Criar demanda com tipo próprio/ }).click()
  const d = dialogo(page)
  await expect(d.getByLabel('Título da demanda *')).toHaveValue('Exportar relatório para Excel')
  await d.getByLabel('Nome do tipo *').fill('Inclusão de função')
  await d.getByRole('button', { name: 'Continuar com esta demanda' }).click()
  await expect(page.getByText(/Trilha para/)).toBeVisible()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Confirmar e abrir a primeira etapa' }).click()
  await expect(page).toHaveURL(/demandas\/DEM-2026-0009\/etapas\//)
  await page.goto('./demandas/DEM-2026-0009')
  await expect(page.getByText('Tipo pontual')).toBeVisible()
  await expect(page.getByText('Inclusão de função').first()).toBeVisible()
})

test('Ver fluxo: retirar uma etapa só para esta demanda', async ({ page }) => {
  await preencherDadosBasicos(page)
  const card = page.locator('main .relative').filter({ hasText: 'Nova funcionalidade ou alteração relevante' })
  await card.getByRole('button', { name: 'Ver fluxo' }).click()
  const d = dialogo(page)
  await d.getByRole('button', { name: 'Retirar etapas para esta demanda' }).click()
  await expect(d.locator('li').filter({ hasText: 'PDSS-10' }).getByText('Não pode sair')).toBeVisible()
  await d.locator('li').filter({ hasText: 'PDSS-02' }).getByRole('button', { name: 'Retirar' }).click()
  await d.getByRole('button', { name: 'Usar este fluxo nesta demanda' }).click()
  await expect(card.getByText(/Ajustado só para esta demanda — sem PDSS-02/)).toBeVisible()
})

test('Quadro: arrastar mostra o caminho e o card indica o destino', async ({ page }) => {
  await page.goto('./demandas?vista=kanban')
  const card = page.locator('main a[draggable="true"]').filter({ hasText: 'DEM-2026-0001' })
  await card.dragTo(coluna(page, '5. Validar segurança'))
  const d = dialogo(page)
  await expect(d.getByText(/Caminho até 5\. Validar segurança/i)).toBeVisible()
  await expect(d.getByText(/chega a 5\. Validar segurança/)).toBeVisible()
  await d.getByRole('button', { name: 'Aprovar' }).click()
  await expect(page.getByText(/a caminho de 5\. Validar segurança: agora com Yuri/)).toBeVisible()
  await expect(card.getByText(/A caminho de 5\. Validar segurança/)).toBeVisible()
  await expect(coluna(page, '4. Testar e homologar').getByText('DEM-2026-0001')).toBeVisible()
})

test('Quadro: arrastar para trás sem ser aprovador só explica', async ({ page }) => {
  await verComo(page, 'yuri')
  await page.goto('./demandas?vista=kanban')
  await page.locator('main a[draggable="true"]').filter({ hasText: 'DEM-2026-0001' }).dragTo(coluna(page, '2. Refinar requisitos'))
  await expect(dialogo(page).getByText(/não volta de fase arrastando/)).toBeVisible()
})

test('Alerta: Rafael cobra Vitor e o alerta chega nas pendências', async ({ page }) => {
  await verComo(page, 'rafael')
  await page.getByRole('button', { name: 'Ver resumo de DEM-2026-0001' }).filter({ visible: true }).click()
  const d = dialogo(page)
  await expect(d.getByText(/Para .*Vitor.* parada há 9 dias/)).toBeVisible()
  await d.getByRole('button', { name: 'Enviar alerta' }).click()
  await expect(page.getByText('Alerta enviado.')).toBeVisible()
  await verComo(page, 'vitor')
  await page.goto('./pendencias')
  await expect(page.getByRole('heading', { name: /Alertas recebidos/ })).toBeVisible()
  await page.getByRole('button', { name: 'Marcar como lido' }).click()
  await expect(page.getByRole('heading', { name: /Alertas recebidos/ })).toHaveCount(0)
})

test('Cancelar demanda (patrocinador)', async ({ page }) => {
  await verComo(page, 'regilson')
  await page.goto('./demandas/DEM-2026-0004')
  await page.getByRole('button', { name: 'Cancelar demanda' }).click()
  const d = dialogo(page)
  await d.getByRole('textbox').fill('Atendida por outro sistema.')
  await d.getByRole('button', { name: 'Cancelar demanda' }).click()
  await expect(page.getByText(/Demanda cancelada.* por Regilson/)).toBeVisible()
  await expect(page.getByRole('link', { name: /etapa atual/ })).toHaveCount(0)
})

test('Matriz RACI editável: mudar o responsável muda quem preenche a etapa', async ({ page }) => {
  await page.goto('./raci')
  await page.getByRole('button', { name: 'Editar matriz' }).click()
  await page.getByRole('button', { name: 'Responsável (executa): Rodrigo na PDSS-03' }).click()
  await page.getByRole('button', { name: 'Responsável (executa): Yuri na PDSS-03' }).click()
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.getByText(/Matriz RACI salva: 1 etapa/)).toBeVisible()
  await expect(page.getByText(/PDSS-03 — R: \+Yuri, −Rodrigo/)).toBeVisible()

  await verComo(page, 'yuri')
  await page.goto('./demandas/DEM-2026-0004')
  await page.getByRole('link', { name: /etapa atual/ }).click()
  await expect(page.getByText('Alterada pela gestão')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enviar para aprovação' })).toBeVisible()

  await verComo(page, 'rodrigo')
  await expect(page.getByRole('button', { name: 'Enviar para aprovação' })).toHaveCount(0)
})

test('Matriz RACI: só a gestão edita', async ({ page }) => {
  await verComo(page, 'yuri')
  await page.goto('./raci')
  await expect(page.getByRole('button', { name: 'Editar matriz' })).toBeDisabled()
})

test('Impressão abre no layout do documento', async ({ page }) => {
  await page.goto('./demandas/DEM-2026-0001')
  await page.getByRole('link', { name: /etapa atual/ }).click()
  const [impressao] = await Promise.all([page.waitForEvent('popup'), page.getByRole('link', { name: 'Imprimir / gerar PDF' }).click()])
  await expect(impressao.getByRole('heading', { name: /PDSS-08 \| Plano e registro de testes/i })).toBeVisible()
  await expect(impressao.getByText(/PDSS-08 • v0\.1 \| Minuta para validação/)).toBeVisible()
})

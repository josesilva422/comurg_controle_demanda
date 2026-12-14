/**
 * Teste de fumaça do motor do PDSS: percorre a trilha completa de cada tipo de
 * demanda, trocando de usuário como na interface, e confere as regras principais.
 * Uso: npm run teste:fluxo
 */
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const f = await server.ssrLoadModule('/src/lib/fluxo.ts')
const cfg = await server.ssrLoadModule('/src/config/pdss.ts')
const seed = await server.ssrLoadModule('/src/data/seed.ts')

let falhas = 0
const ok = (cond, msg) => {
  if (!cond) {
    falhas++
    console.error('  FALHOU:', msg)
  }
}
const deveFalhar = (fn, msg) => {
  try {
    fn()
    ok(false, `${msg} (deveria ter sido recusado)`)
  } catch {
    /* esperado */
  }
}

let t = Date.parse('2026-11-02T12:00:00Z')
const agora = () => new Date((t += 3600_000)).toISOString()

function percorrer(tipo, extras = {}) {
  const input = {
    titulo: `Teste ${tipo}`, sistema: 'Sistema X', areaSolicitante: 'Área Y', solicitanteNome: 'Solicitante', descricao: 'Problema.',
    natureza: 'tecnica', tipo, risco: 'medio', consolidado: false, dadosPessoais: false, ...extras,
  }
  let d = f.criarDemanda(input, `DEM-T-${tipo}`, 'vitor', agora())
  let vinculada
  let passos = 0
  while (f.etapaAtual(d) && passos++ < 40) {
    const e = f.etapaAtual(d)
    ok(e.status !== 'nao_iniciada', `${tipo}: etapa ${f.codigoEtapa(e)} ficou presa em "não iniciada"`)
    if (e.codigos.includes('13')) {
      const e11 = d.etapas.find((x) => x.codigos.includes('11'))
      ok(!e11 || e11.status === 'aprovada', `${tipo}: 13 liberada sem a 11 aprovada`)
    }
    const valores = e.codigos.includes('18') ? { '18.correcao': 'sim' } : {}
    const executor = e.responsavel
    ok(f.podePreencher(d, e, executor), `${tipo}: ${cfg.nomePessoa(executor)} não consegue preencher ${f.codigoEtapa(e)}`)
    d = f.enviarParaAprovacao(d, e.id, valores, executor, agora())
    const e2 = d.etapas.find((x) => x.id === e.id)
    const { aprovador } = f.resolverAprovador(d, e2)
    ok(aprovador !== executor, `${tipo}: ${f.codigoEtapa(e)} aprovada pelo próprio executor`)
    const outro = cfg.PESSOAS.find((p) => p.id !== aprovador).id
    deveFalhar(() => f.aprovar(d, e.id, outro, agora()), `${tipo}: ${outro} aprovou sem ser o aprovador`)
    if (!f.dispensavel(e2)) deveFalhar(() => f.marcarNaoAplicavel(d, e.id, aprovador, agora(), 'x'), `${tipo}: ${f.codigoEtapa(e)} dispensada`)
    deveFalhar(() => f.devolver(d, e.id, aprovador, agora(), '   '), `${tipo}: devolução sem motivo`)
    const r = f.aprovar(d, e.id, aprovador, agora())
    d = r.demanda
    if (r.vinculada) vinculada = r.vinculada
  }
  ok(f.statusDemanda(d) === 'concluida', `${tipo}: não concluiu (status ${f.statusDemanda(d)})`)
  ok(d.concluidaEm, `${tipo}: sem data de conclusão`)
  return { d, vinculada }
}

for (const tipo of cfg.TIPOS_DEMANDA) {
  const { d, vinculada } = percorrer(tipo.id)
  console.log(`✓ ${tipo.nome}: ${d.etapas.length} etapas, ${d.auditoria.length} eventos de auditoria`)
  if (tipo.id === 'incidente') ok(vinculada?.tipo === 'correcao' && vinculada.vinculadaA === d.id, 'incidente não gerou correção vinculada')
  if (tipo.id === 'emergencia') ok(d.etapas.filter((e) => e.regularizacao).every((e) => e.prazo), 'emergência sem prazo de regularização')
}

// Registro consolidado (risco baixo): 03, 06, 07 e 08 viram um formulário só.
{
  const { d } = percorrer('correcao', { risco: 'baixo', consolidado: true })
  ok(d.etapas.some((e) => e.codigos.join() === '03,06,07,08'), 'consolidado não agrupou 03/06/07/08')
  console.log('✓ Correção com registro consolidado')
}

// Segregação: Vitor executa a 06 → Rodrigo aprova; e não autoriza a publicação (11).
{
  let d = f.criarDemanda({ titulo: 'Seg', sistema: 'S', areaSolicitante: 'A', solicitanteNome: 'M', descricao: 'D', natureza: 'negocio', tipo: 'correcao', risco: 'medio', consolidado: false, dadosPessoais: false }, 'DEM-T-SEG', 'vitor', agora())
  while (!f.etapaAtual(d).codigos.includes('06')) {
    const e = f.etapaAtual(d)
    d = f.enviarParaAprovacao(d, e.id, {}, e.responsavel, agora())
    d = f.aprovar(d, e.id, f.resolverAprovador(d, f.etapaAtual(d)).aprovador, agora()).demanda
  }
  const e6 = f.etapaAtual(d)
  d = f.enviarParaAprovacao(d, e6.id, {}, 'vitor', agora())
  const r = f.resolverAprovador(d, f.etapaAtual(d))
  ok(r.aprovador === 'rodrigo' && r.substituicao?.original === 'vitor', 'segregação Vitor → Rodrigo na 06')
  const e11 = d.etapas.find((e) => e.codigos.includes('11'))
  ok(f.resolverAprovador(d, e11, 'abner').aprovador === 'rodrigo', 'quem desenvolveu (Vitor) autorizaria a publicação')
  const e13 = d.etapas.find((e) => e.codigos.includes('13'))
  ok(f.resolverAprovador(d, e13, 'abner').aprovador === 'rodrigo', 'PDSS-00: quando Vitor desenvolve, Rodrigo deveria aprovar a publicação (13)')
  const e7 = d.etapas.find((e) => e.codigos.includes('07'))
  ok(f.resolverAprovador(d, e7, 'natanael').aprovador === 'rodrigo', 'PDSS-00: quando Vitor desenvolve, Rodrigo deveria aprovar a revisão (07)')
  ok(!f.executoresPermitidos(d, e7).includes('vitor'), 'autor da 06 pode revisar o próprio código (07)')
  console.log('✓ Segregação de funções')
}

// Trilha personalizada: validação e uso no cadastro.
{
  ok(f.validarTrilha('correcao', ['01', '17', '06', '07', '08', '09', '11', '13']).erros.length > 0, 'retirar a PDSS-10 (obrigatória) deveria dar erro')
  ok(f.validarTrilha('correcao', ['01', '17', '06', '07', '08', '09', '10', '13', '11']).erros.length > 0, '11 depois da 13 deveria dar erro')
  ok(f.validarTrilha('correcao', ['01', '17', '06', '06']).erros.length > 0, 'etapa repetida deveria dar erro')
  const custom = ['01', '17', '03', '06', '07', '08', '10', '11', '13']
  ok(f.validarTrilha('correcao', custom).erros.length === 0, 'trilha personalizada válida foi recusada')
  const { d } = percorrer('correcao', { trilhaPersonalizada: custom })
  ok(f.trilhaIgual(d.etapas.map((e) => e.codigos[0]), custom), 'trilha personalizada não foi usada')
  ok(d.auditoria.some((a) => a.acao === 'Trilha personalizada'), 'personalização da trilha não foi para a auditoria')
  console.log('✓ Trilha personalizada')
}

// Dados de demonstração coerentes.
{
  const demo = seed.gerarDadosDemo()
  ok(demo.demandas.length === 8, 'demo deveria ter 8 demandas')
  const st = demo.demandas.map((d) => f.statusDemanda(d))
  for (const s of ['aguardando_aprovacao', 'devolvida', 'concluida', 'regularizacao_pendente']) ok(st.includes(s), `demo sem demanda "${s}"`)
  ok(demo.demandas.some((d) => f.estaParada(d) && f.responsavelAtual(d) === 'vitor' && f.diasParada(d) === 9), 'demo sem demanda parada há 9 dias com Vitor')
  console.log(`✓ Dados de demonstração: ${st.join(', ')}`)
}

await server.close()
if (falhas) {
  console.error(`\n${falhas} verificação(ões) falharam.`)
  process.exit(1)
}
console.log('\nTodas as verificações passaram.')

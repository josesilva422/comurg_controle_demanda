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
const repo = await server.ssrLoadModule('/src/data/repository.ts')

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

/** Preenche o mínimo exigido para enviar a etapa (um campo; linha na matriz se for a PDSS-19). */
function preencher(d, e, extra = {}) {
  const campos = f.camposDoRegistro(e)
  if (campos.some((c) => c.tipo === 'tabela') && !d.rastreabilidade.length) {
    d = f.salvarRastreabilidade(d, [{ id: 'r1', demanda: d.id, requisito: 'RF-01', criterio: 'CA-01', commit: 'abc', teste: 'CT-01 ok', aceite: 'ok', versao: 'v1' }], 'rodrigo', agora())
  }
  const texto = campos.find((c) => c.tipo !== 'tabela')
  return { d, valores: { ...(texto ? { [texto.id]: 'Registro de teste' } : {}), ...extra } }
}

let vaziasTestadas = 0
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
    const executor = e.responsavel
    if (f.camposVazios(d, e).length === f.camposDoRegistro(e).length) {
      deveFalhar(() => f.enviarParaAprovacao(d, e.id, {}, executor, agora()), `${tipo}: ${f.codigoEtapa(e)} enviada com todos os campos vazios`)
      vaziasTestadas++
    }
    const p = preencher(d, e, e.codigos.includes('18') ? { '18.correcao': 'sim' } : {})
    d = p.d
    const valores = p.valores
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
    const p = preencher(d, e)
    d = f.enviarParaAprovacao(p.d, e.id, p.valores, e.responsavel, agora())
    d = f.aprovar(d, e.id, f.resolverAprovador(d, f.etapaAtual(d)).aprovador, agora()).demanda
  }
  const e6 = f.etapaAtual(d)
  const p6 = preencher(d, e6)
  d = f.enviarParaAprovacao(p6.d, e6.id, p6.valores, 'vitor', agora())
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

ok(vaziasTestadas > 20, `poucas etapas vazias testadas (${vaziasTestadas})`)
console.log(`✓ Envio com todos os campos vazios recusado (${vaziasTestadas} etapas)`)

// Cancelamento (proposta): só o patrocinador cancela; depois nada mais pode ser feito.
{
  const base = { titulo: 'Can', sistema: 'S', areaSolicitante: 'A', solicitanteNome: 'M', descricao: 'D', natureza: 'negocio', tipo: 'evolucao', risco: 'medio', consolidado: false, dadosPessoais: false }
  let d = f.criarDemanda(base, 'DEM-T-CAN', 'solicitante', agora())
  ok(f.quemPodeCancelar(d).join() === 'regilson', 'cancelamento deveria caber ao patrocinador (Regilson, negócio)')
  deveFalhar(() => f.cancelarDemanda(d, 'vitor', agora(), 'x'), 'Vitor cancelou sem ser o patrocinador')
  deveFalhar(() => f.cancelarDemanda(d, 'regilson', agora(), '  '), 'cancelamento sem justificativa')
  d = f.cancelarDemanda(d, 'regilson', agora(), 'Não priorizada.')
  const e = f.primeiraAberta(d)
  ok(f.statusDemanda(d) === 'cancelada' && !f.etapaAtual(d) && !f.estaAtiva(d), 'demanda cancelada com status errado')
  ok(!f.podePreencher(d, e, e.responsavel), 'demanda cancelada ainda pode ser preenchida')
  ok(f.quemPodeCancelar(d).length === 0, 'demanda cancelada pode ser cancelada de novo')
  ok(d.auditoria.some((a) => a.acao === 'Demanda cancelada'), 'cancelamento não foi para a auditoria')
  console.log('✓ Cancelamento de demanda')
}

// Prazo: no prazo, vencendo e vencido (dias de calendário).
{
  const hoje = new Date('2026-12-16T15:00:00')
  const em = (dias) => new Date(hoje.getTime() + dias * 86400000).toISOString()
  ok(f.situacaoPrazo(em(5), hoje.getTime()).estado === 'no_prazo', 'prazo em 5 dias deveria estar no prazo')
  ok(f.situacaoPrazo(em(1), hoje.getTime()).estado === 'vencendo', 'prazo amanhã deveria estar vencendo')
  ok(f.situacaoPrazo(em(0), hoje.getTime()).texto === 'Vence hoje', 'prazo hoje deveria dizer "Vence hoje"')
  const v = f.situacaoPrazo(em(-3), hoje.getTime())
  ok(v.estado === 'vencido' && v.texto === 'Vencido há 3 dias', `prazo de 3 dias atrás deveria estar vencido (veio "${v.texto}")`)
  console.log('✓ Situação de prazo')
}

// Painel por perfil: quem está envolvido em cada demanda.
{
  const demo = seed.gerarDadosDemo()
  const de = (id) => demo.demandas.find((d) => d.id === id)
  const dns = de('DEM-2026-0008') // infraestrutura: Vitor registrou, Rodrigo enviou a 20, aguarda TI Comurg
  ok(f.demandaEnvolve(dns, 'ti'), 'TI Comurg deveria ver a demanda de DNS que aguarda sua aprovação')
  ok(f.demandaEnvolve(dns, 'rodrigo'), 'Rodrigo deveria ver a demanda de DNS que ele preencheu')
  ok(!f.demandaEnvolve(dns, 'natanael'), 'Natanael não deveria ver a demanda de DNS')
  const minhasTi = demo.demandas.filter((d) => f.demandaEnvolve(d, 'ti')).length
  ok(minhasTi > 0 && minhasTi < demo.demandas.length, `filtro da TI Comurg deveria reduzir a lista (veio ${minhasTi})`)
  ok(cfg.PERFIS_VISAO_GERAL.includes('vitor') && !cfg.PERFIS_VISAO_GERAL.includes('yuri'), 'perfis de visão geral inesperados')
  console.log(`✓ Painel por perfil (TI Comurg vê ${minhasTi} de ${demo.demandas.length})`)
}

// Alertas de cobrança: só para demanda parada/prazo, só gestão, nunca para si mesmo, com intervalo mínimo.
{
  const demo = seed.gerarDadosDemo()
  const parada = demo.demandas.find((d) => d.id === 'DEM-2026-0001') // parada há 9 dias, aguardando Vitor
  const agoraMs = Date.now()
  const quando = new Date(agoraMs).toISOString()
  ok(f.regraAlerta(parada, 'rafael', agoraMs).pode, 'Rafael deveria poder alertar Vitor sobre demanda parada há 9 dias')
  ok(!f.regraAlerta(parada, 'vitor', agoraMs).pode, 'Vitor não deveria alertar a si mesmo')
  ok(!f.regraAlerta(parada, 'yuri', agoraMs).pode, 'Yuri não deveria poder enviar alertas')
  const recente = demo.demandas.find((d) => d.id === 'DEM-2026-0008') // DNS, parada há 2 dias
  ok(!f.regraAlerta(recente, 'rafael', agoraMs).pode, 'demanda parada há 2 dias não deveria aceitar alerta')
  deveFalhar(() => f.enviarAlerta(parada, 'rafael', quando, '  '), 'alerta sem mensagem')
  let d = f.enviarAlerta(parada, 'rafael', quando, 'Favor dar andamento.')
  ok(d.alertas.length === 1 && d.alertas[0].para === 'vitor', 'alerta deveria ir para Vitor')
  ok(d.auditoria.at(-1).acao === 'Alerta enviado', 'alerta não foi para a auditoria')
  deveFalhar(() => f.enviarAlerta(d, 'regilson', quando, 'De novo.'), 'segundo alerta antes do intervalo mínimo')
  deveFalhar(() => f.marcarAlertaLido(d, d.alertas[0].id, 'rafael', quando), 'quem não recebeu marcou como lido')
  d = f.marcarAlertaLido(d, d.alertas[0].id, 'vitor', quando)
  ok(d.alertas[0].lidoEm, 'alerta não ficou marcado como lido')
  const depois = agoraMs + 25 * 3600_000
  ok(f.regraAlerta(d, 'regilson', depois).pode, 'depois do intervalo mínimo deveria aceitar novo alerta')
  console.log('✓ Alertas de cobrança')
}

// Tipos personalizados: modelo recorrente (só gestão, fluxo válido) e tipo pontual.
{
  const trilha = ['01', '17', '03', '06', '07', '08', '09', '10', '11', '13']
  const quando = new Date().toISOString()
  const m = f.criarModelo({ nome: 'Melhoria no site', descricao: 'x', base: 'evolucao', trilha }, 'vitor', quando)
  ok(m.id && m.base === 'evolucao', 'modelo recorrente não foi criado')
  deveFalhar(() => f.criarModelo({ nome: 'Outro', descricao: '', base: 'evolucao', trilha }, 'yuri', quando), 'Yuri salvou tipo recorrente')
  deveFalhar(() => f.criarModelo({ nome: 'melhoria NO site', descricao: '', base: 'evolucao', trilha }, 'vitor', quando, [m]), 'modelo com nome repetido')
  deveFalhar(() => f.criarModelo({ nome: 'Sem segurança', descricao: '', base: 'evolucao', trilha: trilha.filter((c) => c !== '10') }, 'vitor', quando), 'modelo sem a etapa 10 obrigatória')
  deveFalhar(() => f.criarModelo({ nome: '   ', descricao: '', base: 'evolucao', trilha }, 'vitor', quando), 'modelo sem nome')
  const cadastro = { titulo: 'Atualizar páginas', sistema: 'Site', areaSolicitante: 'Comunicação', solicitanteNome: '', descricao: 'Páginas desatualizadas.', natureza: 'negocio', risco: 'medio', consolidado: true, dadosPessoais: false }
  const mc = f.criarModelo({ nome: 'Atualização do site', descricao: '', base: 'evolucao', trilha, dados: cadastro }, 'vitor', quando)
  ok(mc.dados?.titulo === 'Atualizar páginas' && mc.dados.consolidado === false, 'modelo deveria guardar o cadastro (e só consolidar com risco baixo)')
  deveFalhar(() => f.criarModelo({ nome: 'Sem título', descricao: '', base: 'evolucao', trilha, dados: { ...cadastro, titulo: ' ' } }, 'vitor', quando), 'modelo com cadastro sem título')
  const { d } = percorrer('evolucao', { trilhaPersonalizada: trilha, tipoPersonalizado: { nome: 'Inclusão de função', descricao: '', recorrente: false } })
  ok(f.nomeTipoDemanda(d) === 'Inclusão de função', 'nome do tipo pontual não aparece')
  ok(d.auditoria[0].comentario.includes('tipo pontual'), 'auditoria não registra o tipo pontual')
  const demo = seed.gerarDadosDemo()
  ok(demo.modelos?.length === 1 && demo.modelos[0].dados?.sistema === 'Site institucional', 'demonstração deveria trazer um modelo recorrente com cadastro')
  ok(repo.lerBackup(JSON.stringify(repo.gerarBackup(demo))).modelos.length === 1, 'backup não leva os modelos')
  console.log('✓ Tipos personalizados (recorrente e pontual)')
}

// Quadro: arrastar não pula o processo.
{
  const demo = seed.gerarDadosDemo()
  const d1 = demo.demandas.find((d) => d.id === 'DEM-2026-0001') // fase 4, aguardando Vitor
  ok(f.movimentoQuadro(d1, 6) === 'avancar' && f.movimentoQuadro(d1, 2) === 'voltar' && f.movimentoQuadro(d1, 4) === 'mesma', 'movimento no quadro errado')
  ok(f.acaoNoQuadro(d1, 'vitor') === 'aprovar' && f.acaoNoQuadro(d1, 'yuri') === 'nenhuma', 'ação no quadro errada para a DEM-0001')
  const d4 = demo.demandas.find((d) => d.id === 'DEM-2026-0004') // devolvida com Rodrigo
  ok(f.acaoNoQuadro(d4, 'rodrigo') === 'preencher', 'Rodrigo deveria poder completar a etapa devolvida pelo quadro')
  const concluida = demo.demandas.find((d) => d.id === 'DEM-2026-0003')
  ok(f.movimentoQuadro(concluida, 7) === 'bloqueado', 'demanda concluída não deveria ser arrastável')
  // Caminho até a fase 5: 08 (aprovar, Vitor) → 09 (preencher) → chega na 10.
  const c = f.caminhoAteFase(d1, 5)
  ok(c.alcanca && c.passos.map((p) => p.etapa.codigos[0]).join() === '08,09,10' && c.passos.at(-1).chegada, `caminho até a fase 5 errado: ${c.passos.map((p) => p.etapa.codigos[0])}`)
  ok(c.passos[0].quem === 'vitor' && c.passos[0].acao === 'aprovar', 'primeiro passo deveria ser Vitor aprovar a 08')
  let dm = f.marcarMetaQuadro(d1, 5, 'vitor', new Date().toISOString())
  ok(f.metaPendente(dm)?.fase === 5, 'destino marcado no quadro não ficou pendente')
  ok(!f.metaPendente(f.marcarMetaQuadro(d1, 4, 'vitor', new Date().toISOString())), 'destino na mesma fase não deveria ficar pendente')
  console.log('✓ Quadro: arrastar segue o fluxo e mostra o caminho')
}

// Matriz RACI editável: o motor passa a usar a matriz em vigor.
{
  const demo = seed.gerarDadosDemo()
  const d4 = demo.demandas.find((d) => d.id === 'DEM-2026-0004') // PDSS-03 devolvida (Rodrigo executa, Vitor aprova)
  const e03 = d4.etapas.find((e) => e.codigos.includes('03'))
  ok(f.executoresPermitidos(d4, e03).join() === 'rodrigo', 'padrão: só Rodrigo preenche a 03')
  cfg.definirRaciAlterada({ '03': { R: ['yuri'], A: ['abner'], C: ['solicitante'], I: [] } })
  ok(f.executoresPermitidos(d4, e03).join() === 'yuri', 'RACI alterada: Yuri deveria preencher a 03')
  ok(f.podePreencher(d4, e03, 'yuri') && !f.podePreencher(d4, e03, 'rodrigo'), 'permissão de preencher não seguiu a RACI')
  ok(f.resolverAprovador(d4, e03, 'yuri').aprovador === 'abner', 'RACI alterada: Abner deveria aprovar a 03')
  cfg.definirRaciAlterada({ '03': { R: ['vitor'], A: ['vitor'], C: [], I: [] } })
  const seg = f.resolverAprovador(d4, e03, 'vitor')
  ok(seg.aprovador === 'rodrigo' && seg.substituicao, 'segregação deveria continuar valendo com a RACI alterada')
  cfg.definirRaciAlterada({ '03': { R: ['vitor', 'yuri'], A: ['vitor', 'abner'], C: [], I: [] } })
  ok(f.resolverAprovador(d4, e03, 'vitor').aprovador === 'abner', 'com outro A na matriz, ele deveria assumir antes do substituto')
  cfg.definirRaciAlterada({})
  ok(f.executoresPermitidos(d4, e03).join() === 'rodrigo', 'restaurar padrão não voltou a RACI do Kit')
  ok(f.validarRaci({ '03': { R: [], A: ['vitor'] } }).length === 1 && f.validarRaci({ '03': { R: ['x'], A: [] } }).length === 1, 'validação da RACI (R e A obrigatórios)')
  const padrao03 = cfg.etapaDef('03').raci
  const { alteracoes, mudancas } = f.compararRaci({ '03': { ...padrao03, R: ['yuri'] }, '04': cfg.etapaDef('04').raci }, cfg.raciDe)
  ok(Object.keys(alteracoes).join() === '03' && mudancas[0].includes('+Yuri') && mudancas[0].includes('−Rodrigo'), `comparação da RACI errada: ${mudancas}`)
  console.log('✓ Matriz RACI editável')
}

// Exportar / importar dados.
{
  const demo = seed.gerarDadosDemo()
  const lido = repo.lerBackup(JSON.stringify(repo.gerarBackup(demo)))
  ok(lido.demandas.length === demo.demandas.length && lido.sequencia === demo.sequencia, 'backup não volta igual ao exportado')
  deveFalhar(() => repo.lerBackup('{isso não é json'), 'JSON inválido foi aceito')
  deveFalhar(() => repo.lerBackup(JSON.stringify({ app: 'outro', demandas: [] })), 'arquivo de outro sistema foi aceito')
  deveFalhar(() => repo.lerBackup(JSON.stringify({ ...repo.gerarBackup(demo), versaoEsquema: 1 })), 'backup de versão antiga foi aceito')
  console.log('✓ Exportar / importar dados')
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

/**
 * Dados de demonstração (fictícios). As demandas são construídas executando as
 * próprias regras do motor (src/lib/fluxo.ts), com datas retroativas, para que a
 * trilha de auditoria seja coerente com o estado de cada uma.
 */
import type { PessoaId } from '../config/pdss'
import {
  DIA_MS,
  adicionarAnexo,
  aprovar,
  criarDemanda,
  devolver,
  enviarParaAprovacao,
  etapaAtual,
  formatarId,
  marcarNaoAplicavel,
  registrarVinculo,
  resolverAprovador,
  salvarRascunho,
  salvarRastreabilidade,
  uid,
} from '../lib/fluxo'
import { VERSAO_ESQUEMA } from './repository'
import type { Demanda, EstadoPersistido, LinhaRastreabilidade, ModeloDemanda, NovaDemandaInput } from './types'

const ANO = 2026

/** Textos curtos e plausíveis para cada campo (fictícios). */
function textosPadrao(d: Demanda): Record<string, string> {
  const s = d.sistema
  return {
    '01.1': d.descricao,
    '01.2': d.areaSolicitante,
    '01.3': `Reduzir retrabalho e dar transparência ao processo atendido pelo ${s}.`,
    '01.4': 'Cadastro, consulta, relatórios gerenciais e perfis de acesso por área.',
    '01.5': 'Média. Processo atual depende de planilhas e controles manuais.',
    '01.6': 'Planilha atual e fluxo do processo anexados.',
    '02.1': '1) Desenvolvimento interno; 2) Solução de mercado; 3) Manter processo manual.',
    '02.2': 'Alto: afeta a rotina diária da área e a prestação de contas.',
    '02.3': 'Cerca de 6 semanas de uma pessoa desenvolvedora.',
    '02.4': 'Base de servidores do RH e acesso ao ambiente de homologação.',
    '02.5': 'Disponibilidade da equipe concorrendo com sustentação.',
    '02.6': 'Prioridade 2: ganho operacional alto e esforço moderado.',
    '02.7': 'Aprovada para desenvolvimento interno; posição 3 no backlog.',
    '03.1': 'Inclui cadastro e relatórios. Exclui integração com folha de pagamento.',
    '03.2': 'Solicitante, gestor da área, administrador do sistema.',
    '03.3': 'RF-01 Cadastrar registro; RF-02 Consultar; RF-03 Aprovar; RF-04 Emitir relatório.',
    '03.4': 'RNF-01 Resposta < 2 s; RNF-02 Acesso por perfil; RNF-03 Log de alterações.',
    '03.5': 'RN-01 Só o gestor da área aprova; RN-02 Registro aprovado não pode ser alterado.',
    '03.6': 'CA-01 a CA-04, um por requisito funcional, validados com o solicitante.',
    '03.7': 'Usa nome e matrícula de empregados (dado pessoal). Sem integração externa.',
    '04.1': 'Aplicação web, API e banco relacional no ambiente institucional.',
    '04.2': 'Diagrama C4 nível 2 anexado; fluxo navegador → API → banco.',
    '04.3': 'React (padrão da equipe), API REST, PostgreSQL.',
    '04.4': 'Entidades principais com chaves e trilha de alteração.',
    '04.5': 'Autenticação institucional; sem outras integrações.',
    '04.6': 'Desenvolvimento, homologação e produção.',
    '04.7': 'Acesso por perfil; segredos fora do repositório; logs de auditoria.',
    '05.1': `Repositório institucional "${s.toLowerCase().replace(/\s+/g, '-')}" com acesso da equipe de TI.`,
    '05.2': 'Front-end: Yuri; API: Natanael; banco: Rodrigo.',
    '05.3': 'Bibliotecas de código aberto (MIT/Apache); sem licença comercial.',
    '05.4': 'PostgreSQL; migrações versionadas no repositório.',
    '05.5': 'Variáveis por ambiente documentadas no README do repositório.',
    '05.6': 'README com passos de instalação e execução.',
    '05.7': 'Cofre de segredos institucional (sem valores neste registro).',
    '06.1': 'RF-01 a RF-04.',
    '06.2': 'Cadastro (Yuri), relatórios (Natanael), revisão (Rodrigo).',
    '06.3': '12 dias úteis.',
    '06.4': 'Branch por tarefa a partir de develop; merge por pull request.',
    '06.5': 'Ambiente de homologação disponível.',
    '06.6': 'Código versionado, testes passando, revisão registrada.',
    '07.1': 'PR #42 — commit a1b2c3d.',
    '07.2': 'Autor e revisor registrados nesta etapa (revisão independente).',
    '07.3': 'Padrões da equipe seguidos; nomes claros.',
    '07.4': 'Testes unitários cobrindo regras de negócio.',
    '07.5': 'Sem dependência vulnerável conhecida.',
    '07.6': '2 achados menores corrigidos no mesmo PR.',
    '07.7': 'Aprovada.',
    '08.1': 'Homologação — versão 1.0.0-rc1.',
    '08.2': 'CT-01 (RF-01), CT-02 (RF-02), CT-03 (RF-03), CT-04 (RF-04).',
    '08.3': 'Massa fictícia de 50 registros.',
    '08.4': 'Todos os casos com resultado obtido igual ao esperado.',
    '08.5': 'Capturas de tela e relatório de execução anexados.',
    '08.6': '1 defeito de baixa severidade (alinhamento de coluna), corrigido.',
    '08.7': 'Reteste e regressão executados sem falhas.',
    '09.1': '1.0.0-rc1',
    '09.2': 'Cadastro, aprovação e relatório do mês.',
    '09.3': 'Cenários executados com a área; evidências anexadas.',
    '09.4': 'Nenhuma pendência impeditiva.',
    '09.5': `De acordo. Atende ao solicitado. — Solicitante, ${d.areaSolicitante}.`,
    '09.6': 'Apto para seguir à validação de segurança.',
    '10.1': 'Autenticação institucional; perfis revisados.',
    '10.2': 'Segredos no cofre; nenhum segredo no repositório.',
    '10.3': 'Varredura de dependências sem achado crítico.',
    '10.4': 'Logs de acesso e de alteração ativos.',
    '10.5': 'Dados pessoais mínimos; acesso restrito por perfil.',
    '10.6': 'Sem achado impeditivo.',
    '10.7': 'Relatório de varredura anexado.',
    '11.1': 'Versão 1.0.0 — primeira publicação.',
    '11.2': 'PDSS-08 e PDSS-09 aprovadas.',
    '11.3': 'PDSS-10 aprovada sem impeditivos.',
    '11.4': 'PDSS-12 anexado.',
    '11.5': 'Baixos e aceitos.',
    '11.6': 'Autorizada a publicação na janela prevista.',
    '12.1': 'Produção — sábado, 8h às 10h.',
    '12.2': 'Backup do banco e comunicado à área.',
    '12.3': 'Backup completo antes da implantação.',
    '12.4': '1) Backup (Abner); 2) Deploy (Abner); 3) Validação (Yuri).',
    '12.5': 'Teste de fumaça com 3 cenários principais.',
    '12.6': 'Falha no teste de fumaça → restaurar versão anterior e backup.',
    '12.7': 'E-mail à área solicitante antes e depois.',
    '13.1': 'Autorização PDSS-11 aprovada.',
    '13.2': 'v1.0.0 — commit f9e8d7c.',
    '13.3': 'Produção.',
    '13.4': 'Conforme plano de implantação.',
    '13.5': 'Teste de fumaça aprovado.',
    '13.6': 'Não foi necessário.',
    '13.7': 'Área solicitante comunicada.',
    '17.1': `${s} — versão em produção.`,
    '17.2': d.descricao,
    '17.3': `Corretiva — criticidade ${d.risco}.`,
    '17.4': 'Afeta o módulo indicado; sem impacto em integrações.',
    '17.5': 'Teste do cenário afetado e regressão do módulo.',
    '17.6': 'Reverter para a versão anterior.',
    '17.7': 'Será vinculada à próxima publicação.',
    '18.1': `${s} — data do registro.`,
    '18.2': 'Serviço indisponível para usuários internos e externos.',
    '18.3': 'Alta.',
    '18.4': 'Abner; escalonado a Vitor.',
    '18.5': 'Reinício do serviço e limpeza de fila.',
    '18.6': 'Falha de tratamento em rotina agendada.',
    '18.7': 'Serviço restabelecido e monitorado por 24 h.',
    '20.1': `${s} — produção.`,
    '20.2': 'Balanceador interno e firewall de borda.',
    '20.3': 'Novo registro CNAME para o domínio institucional.',
    '20.4': 'Janela noturna, quarta-feira.',
    '20.5': 'Resolução de nome conferida externamente.',
    '20.6': 'Vitor e Abner comunicados.',
  }
}

/** Constrói uma demanda executando ações com datas retroativas. */
class Roteiro {
  d: Demanda
  t: number
  vinculada?: NovaDemandaInput
  constructor(input: NovaDemandaInput, id: string, por: PessoaId, diasAtras: number) {
    this.t = Date.now() - diasAtras * DIA_MS
    this.d = criarDemanda(input, id, por, this.em())
  }
  em() {
    return new Date(this.t).toISOString()
  }
  passa(dias: number) {
    this.t += dias * DIA_MS
    return this
  }
  private atual() {
    return etapaAtual(this.d)!
  }
  private valores(extra: Record<string, string> = {}) {
    const base = textosPadrao(this.d)
    const e = this.atual()
    const v: Record<string, string> = {}
    for (const k of Object.keys(base)) if (e.codigos.includes(k.slice(0, 2))) v[k] = base[k]
    return { ...v, ...extra }
  }
  rascunho(por: PessoaId, extra: Record<string, string> = {}) {
    this.d = salvarRascunho(this.d, this.atual().id, this.valores(extra), por, this.em())
    return this
  }
  envia(por: PessoaId, extra: Record<string, string> = {}, dias = 1) {
    this.passa(dias)
    this.d = enviarParaAprovacao(this.d, this.atual().id, this.valores(extra), por, this.em())
    return this
  }
  aprova(comentario?: string, dias = 1) {
    this.passa(dias)
    const e = this.atual()
    const r = aprovar(this.d, e.id, resolverAprovador(this.d, e).aprovador, this.em(), comentario)
    this.d = r.demanda
    if (r.vinculada) this.vinculada = r.vinculada
    return this
  }
  ciclo(por: PessoaId, extra: Record<string, string> = {}, comentario?: string) {
    return this.envia(por, extra).aprova(comentario)
  }
  devolve(motivo: string, dias = 1) {
    this.passa(dias)
    const e = this.atual()
    this.d = devolver(this.d, e.id, resolverAprovador(this.d, e).aprovador, this.em(), motivo)
    return this
  }
  dispensa(justificativa: string, dias = 0.5) {
    this.passa(dias)
    const e = this.atual()
    this.d = marcarNaoAplicavel(this.d, e.id, resolverAprovador(this.d, e).aprovador, this.em(), justificativa)
    return this
  }
  anexo(nome: string, tamanhoKb: number, por: PessoaId) {
    this.d = adicionarAnexo(this.d, { nome, tamanhoKb, por, em: this.em(), etapaId: this.atual()?.id })
    return this
  }
  rastreabilidade(linhas: Omit<LinhaRastreabilidade, 'id' | 'demanda'>[], por: PessoaId) {
    this.d = salvarRastreabilidade(this.d, linhas.map((l) => ({ ...l, id: uid('rs'), demanda: this.d.id })), por, this.em())
    return this
  }
}

const base = (p: Partial<NovaDemandaInput> & Pick<NovaDemandaInput, 'titulo' | 'sistema' | 'tipo' | 'descricao'>): NovaDemandaInput => {
  const areaSolicitante = p.areaSolicitante ?? 'Diretoria Operacional'
  return {
    areaSolicitante,
    solicitanteNome: `Solicitante — ${areaSolicitante}`,
    natureza: 'negocio',
    risco: 'medio',
    consolidado: false,
    dadosPessoais: false,
    ...p,
  }
}

export function gerarDadosDemo(): EstadoPersistido {
  const id = (n: number) => formatarId(ANO, n)
  const demandas: Demanda[] = []

  // 1) Sistema novo, interno, fase 4, aguardando aprovação da 08 há 9 dias (parada com Vitor).
  //    Início há 25 dias + 7 ciclos de 2 dias + envio em 2 dias = envio da 08 há 9 dias.
  const r1 = new Roteiro(
    base({
      titulo: 'Sistema de reserva de veículos da frota',
      sistema: 'Reserva de Veículos',
      tipo: 'sistema_novo',
      descricao: 'Reservas de veículos feitas por telefone e planilha, com conflitos de agenda frequentes.',
      areaSolicitante: 'Diretoria Operacional — Gerência de Frota',
      dadosPessoais: true,
    }),
    id(1), 'solicitante', 25,
  )
  r1.anexo('planilha-reservas-atual.xlsx', 84, 'solicitante')
    .ciclo('solicitante', {}, 'Demanda pertinente. Seguir para viabilidade.')
    .ciclo('vitor')
    .ciclo('rodrigo', {}, 'Requisitos validados com a Gerência de Frota.')
    .anexo('diagrama-c4-reserva-veiculos.pdf', 312, 'rodrigo')
    .ciclo('rodrigo')
    .ciclo('rodrigo')
    .ciclo('yuri')
    .ciclo('natanael', { '07.2': 'Autor: Yuri. Revisor: Natanael.' })
    .anexo('relatorio-testes-rc1.pdf', 228, 'yuri')
    .envia('yuri', {}, 2)
    .rastreabilidade([
      { requisito: 'RF-01', criterio: 'CA-01', commit: 'T-12 / a1b2c3d', teste: 'CT-01 — aprovado', aceite: 'Pendente', versao: '—' },
      { requisito: 'RF-02', criterio: 'CA-02', commit: 'T-13 / b4c5d6e', teste: 'CT-02 — aprovado', aceite: 'Pendente', versao: '—' },
      { requisito: 'RF-03', criterio: 'CA-03', commit: 'T-14 / c7d8e9f', teste: 'CT-03 — aprovado', aceite: 'Pendente', versao: '—' },
    ], 'rodrigo')
  demandas.push(r1.d)

  // 2) Integração, na etapa 10 (aguardando Vitor), com achado de segurança registrado.
  const r2 = new Roteiro(
    base({
      titulo: 'Integração do sistema de pesagem com a balança do aterro',
      sistema: 'Controle de Pesagem',
      tipo: 'integracao',
      descricao: 'Pesos digitados manualmente a partir do visor da balança, com erros de transcrição.',
      areaSolicitante: 'Diretoria de Operações — Aterro',
      natureza: 'tecnica',
      risco: 'alto',
    }),
    id(2), 'vitor', 22,
  )
  r2.ciclo('vitor').ciclo('vitor').ciclo('rodrigo').ciclo('rodrigo').ciclo('rodrigo')
    .ciclo('yuri', { '06.2': 'Leitura da balança (Yuri), integração com o cadastro (Natanael).' })
    .ciclo('natanael', { '07.2': 'Autor: Yuri. Revisor: Natanael.' })
    .ciclo('yuri').ciclo('yuri')
    .envia('abner', {
      '10.3': 'Biblioteca de comunicação serial com vulnerabilidade conhecida (CVE fictícia).',
      '10.2': 'Credencial da API da balança encontrada em arquivo de configuração.',
      '10.6': 'ACHADO ALTO: credencial em arquivo de configuração. Correção: mover para o cofre e trocar a credencial. Prazo: 5 dias.',
    })
    .anexo('varredura-dependencias-pesagem.pdf', 156, 'abner')
  demandas.push(r2.d)

  // 3) Correção de bug, risco baixo, registro consolidado, concluída e publicada.
  //    Vitor desenvolveu → aprovação do consolidado e da autorização passa para Rodrigo.
  const r3 = new Roteiro(
    base({
      titulo: 'Erro no cálculo de horas extras do relatório de ponto',
      sistema: 'Ponto Eletrônico',
      tipo: 'correcao',
      descricao: 'Relatório mensal soma horas extras em dobro quando há jornada noturna.',
      areaSolicitante: 'Diretoria Administrativa — RH',
      risco: 'baixo',
      consolidado: true,
    }),
    id(3), 'solicitante', 21,
  )
  r3.ciclo('solicitante').ciclo('vitor')
    .ciclo('vitor', { '07.2': 'Autor: Vitor. Revisor: Rodrigo.' }, 'Registro consolidado conferido.')
    .ciclo('natanael', { '09.5': 'Valores conferidos com a folha de novembro. De acordo.' })
    .ciclo('abner')
    .ciclo('abner', { '11.1': 'v2.3.1 — correção do cálculo de horas extras.' })
    .ciclo('abner', { '13.2': 'v2.3.1 — commit 7e6d5c4.' }, 'Publicação conferida.')
    .rastreabilidade([
      { requisito: 'RF-07', criterio: 'Horas extras noturnas somadas uma vez', commit: 'T-88 / 7e6d5c4', teste: 'CT-19 — aprovado', aceite: 'Aceito (solicitante)', versao: 'v2.3.1' },
    ], 'rodrigo')
  demandas.push(r3.d)

  // 4) Evolução devolvida na etapa 03, com motivo.
  const r4 = new Roteiro(
    base({
      titulo: 'Novo módulo de ordens de serviço de manutenção urbana',
      sistema: 'Gestão de Serviços Urbanos',
      tipo: 'evolucao',
      descricao: 'Ordens de serviço de poda e capina controladas em papel, sem histórico por região.',
      areaSolicitante: 'Diretoria Operacional — Manutenção Urbana',
    }),
    id(4), 'solicitante', 11,
  )
  r4.ciclo('solicitante').ciclo('vitor').ciclo('solicitante')
    .envia('rodrigo')
    .devolve('Faltam critérios de aceite para RF-04 e RF-05. Validar com o solicitante antes de reenviar.')
  demandas.push(r4.d)

  // 5) Incidente resolvido que gerou correção vinculada (6).
  const r5 = new Roteiro(
    base({
      titulo: 'Indisponibilidade do portal de serviços ao cidadão',
      sistema: 'Portal de Serviços',
      tipo: 'incidente',
      descricao: 'Portal fora do ar por 2 horas após rotina noturna de importação.',
      areaSolicitante: 'Assessoria de Comunicação',
      natureza: 'tecnica',
      risco: 'alto',
      dadosPessoais: true,
    }),
    id(5), 'abner', 12,
  )
  r5.anexo('log-servidor-portal.txt', 42, 'abner')
    .ciclo('abner', { '18.correcao': 'sim' }, 'Serviço restabelecido. Correção definitiva aberta.')
  demandas.push(r5.d)

  const r6 = new Roteiro(r5.vinculada!, id(6), 'vitor', 10)
  r6.ciclo('vitor', { '01.1': 'Rotina de importação não trata arquivo vazio e derruba o serviço.' })
    .ciclo('solicitante', { '17.2': 'Correção definitiva do incidente DEM-2026-0005.' })
    .envia('yuri')
  demandas.push(r6.d)
  r5.d = registrarVinculo(r5.d, r6.d.id, 'vitor', r6.d.criadaEm)
  demandas[4] = r5.d

  // 7) Emergência publicada com regularização pendente e prazo vencendo.
  const r7 = new Roteiro(
    base({
      titulo: 'Correção emergencial na emissão de guias de pagamento',
      sistema: 'Arrecadação',
      tipo: 'emergencia',
      descricao: 'Guias emitidas com vencimento errado, impedindo pagamento por contribuintes.',
      areaSolicitante: 'Diretoria Financeira',
      natureza: 'tecnica',
      risco: 'alto',
    }),
    id(7), 'vitor', 12,
  )
  r7.envia('vitor', { '17.3': 'EMERGÊNCIA — corretiva, criticidade alta.' }, 0.1).aprova('Autorizada como emergência.', 0.1)
    .ciclo('abner')
    .ciclo('abner')
    .ciclo('abner', {}, 'Publicação emergencial conferida.')
  demandas.push(r7.d)

  // 8) Mudança de DNS (infraestrutura) em andamento, aguardando TI Comurg.
  const r8 = new Roteiro(
    base({
      titulo: 'Novo endereço para o portal da transparência',
      sistema: 'Portal da Transparência',
      tipo: 'infraestrutura',
      descricao: 'Portal precisa de endereço próprio no domínio institucional.',
      areaSolicitante: 'Controladoria',
      natureza: 'tecnica',
      risco: 'baixo',
    }),
    id(8), 'vitor', 6,
  )
  r8.ciclo('vitor').envia('rodrigo', {}, 2)
  demandas.push(r8.d)

  // Modelo recorrente de exemplo: melhorias pequenas no site, sobre o fluxo de evolução.
  const modelos: ModeloDemanda[] = [{
    id: 'md-melhoria-site',
    nome: 'Melhoria no site institucional',
    descricao: 'Ajustes de conteúdo, páginas e funções simples do site, com teste, segurança e publicação.',
    dados: {
      titulo: 'Atualização de páginas do site institucional',
      sistema: 'Site institucional',
      areaSolicitante: 'Assessoria de Comunicação',
      solicitanteNome: 'Solicitante — Assessoria de Comunicação',
      descricao: 'Páginas de serviços desatualizadas; incluir novas informações e ajustar o layout das páginas indicadas.',
      natureza: 'negocio',
      risco: 'baixo',
      consolidado: false,
      dadosPessoais: false,
    },
    base: 'evolucao',
    trilha: ['01', '17', '03', '06', '07', '08', '09', '10', '11', '13'],
    criadoPor: 'vitor',
    criadoEm: new Date(Date.now() - 30 * DIA_MS).toISOString(),
  }]

  return { versaoEsquema: VERSAO_ESQUEMA, sequencia: 8, demandas, usuarioAtual: 'vitor', modelos }
}


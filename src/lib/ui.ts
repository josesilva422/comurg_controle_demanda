import type { StatusDemanda, StatusEtapa } from '../data/types'

/** Cores de status — iguais em todo o sistema. */
export const STATUS_ETAPA: Record<StatusEtapa, { rotulo: string; badge: string; ponto: string }> = {
  nao_iniciada: { rotulo: 'Não iniciada', badge: 'bg-slate-100 text-slate-600 border-slate-300', ponto: 'bg-slate-300 border-slate-300' },
  em_preenchimento: { rotulo: 'Em preenchimento', badge: 'bg-azul/10 text-azul border-azul/40', ponto: 'bg-azul border-azul' },
  aguardando_aprovacao: { rotulo: 'Aguardando aprovação', badge: 'bg-amber-50 text-amber-800 border-ouro', ponto: 'bg-ouro border-ouro' },
  aprovada: { rotulo: 'Aprovada', badge: 'bg-verde-10 text-verde-escuro border-verde/50', ponto: 'bg-verde border-verde' },
  devolvida: { rotulo: 'Devolvida', badge: 'bg-red-50 text-red-800 border-red-300', ponto: 'bg-red-600 border-red-600' },
  bloqueada: { rotulo: 'Bloqueada', badge: 'bg-red-50 text-red-800 border-red-300', ponto: 'bg-white border-red-600' },
  nao_aplicavel: { rotulo: 'Não aplicável', badge: 'bg-white text-slate-500 border-dashed border-slate-400', ponto: 'bg-white border-dashed border-slate-400' },
}

export const STATUS_DEMANDA: Record<StatusDemanda, { rotulo: string; badge: string }> = {
  em_andamento: { rotulo: 'Em andamento', badge: 'bg-azul/10 text-azul border-azul/40' },
  aguardando_aprovacao: { rotulo: 'Aguardando aprovação', badge: 'bg-amber-50 text-amber-800 border-ouro' },
  devolvida: { rotulo: 'Devolvida', badge: 'bg-red-50 text-red-800 border-red-300' },
  regularizacao_pendente: { rotulo: 'Regularização pendente', badge: 'bg-orange-50 text-orange-800 border-laranja' },
  concluida: { rotulo: 'Concluída', badge: 'bg-verde-10 text-verde-escuro border-verde/50' },
  cancelada: { rotulo: 'Cancelada', badge: 'bg-slate-100 text-slate-600 border-slate-400 line-through decoration-slate-400' },
}

export const dataHora = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

export const data = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—')

export const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`

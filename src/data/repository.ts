import type { EstadoPersistido } from './types'

/**
 * Camada de dados. O MVP usa localStorage; para produção, basta criar outra
 * implementação desta interface (ex.: SupabaseRepository) e trocá-la em `repository`.
 */
export interface Repository {
  carregar(): EstadoPersistido | null
  salvar(estado: EstadoPersistido): void
  limpar(): void
}

export const VERSAO_ESQUEMA = 2
const CHAVE = 'pdss-comurg-mvp'

export class LocalStorageRepository implements Repository {
  carregar(): EstadoPersistido | null {
    try {
      const bruto = localStorage.getItem(CHAVE)
      if (!bruto) return null
      const estado = JSON.parse(bruto) as EstadoPersistido
      if (estado.versaoEsquema !== VERSAO_ESQUEMA) return null
      return estado
    } catch {
      return null
    }
  }

  salvar(estado: EstadoPersistido): void {
    localStorage.setItem(CHAVE, JSON.stringify(estado))
  }

  limpar(): void {
    localStorage.removeItem(CHAVE)
  }
}

export const repository: Repository = new LocalStorageRepository()

// ---------------------------------------------------------------------------
// Cópia de segurança (exportar / importar)
// ---------------------------------------------------------------------------

export const APP_BACKUP = 'pdss-comurg-mvp'

export interface Backup extends EstadoPersistido {
  app: typeof APP_BACKUP
  exportadoEm: string
}

export function gerarBackup(estado: EstadoPersistido, agora = new Date().toISOString()): Backup {
  return { app: APP_BACKUP, exportadoEm: agora, ...estado }
}

/** Confere um arquivo importado e devolve o estado. Lança erro com mensagem em português se não servir. */
export function lerBackup(texto: string): EstadoPersistido {
  let dado: unknown
  try {
    dado = JSON.parse(texto)
  } catch {
    throw new Error('O arquivo não é um JSON válido.')
  }
  const b = dado as Partial<Backup>
  if (!b || typeof b !== 'object' || b.app !== APP_BACKUP) throw new Error('Este arquivo não é uma cópia de dados da Esteira PDSS.')
  if (b.versaoEsquema !== VERSAO_ESQUEMA) throw new Error(`Cópia feita em outra versão do sistema (formato ${b.versaoEsquema}; esperado ${VERSAO_ESQUEMA}).`)
  if (!Array.isArray(b.demandas) || typeof b.sequencia !== 'number') throw new Error('Cópia incompleta: faltam as demandas.')
  for (const d of b.demandas) {
    if (!d || typeof d.id !== 'string' || !Array.isArray(d.etapas) || !Array.isArray(d.auditoria)) throw new Error('Cópia com demanda em formato inválido.')
  }
  const modelos = Array.isArray(b.modelos) ? b.modelos : []
  return { versaoEsquema: b.versaoEsquema, sequencia: b.sequencia, demandas: b.demandas, usuarioAtual: b.usuarioAtual ?? 'vitor', modelos, raci: b.raci ?? {}, historicoRaci: Array.isArray(b.historicoRaci) ? b.historicoRaci : [] }
}

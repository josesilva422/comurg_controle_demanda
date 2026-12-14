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

# Esteira PDSS — orientações para o Claude

MVP visual do PDSS (Processo de Desenvolvimento e Sustentação de Software) da COMURG. Sem backend: dados em `localStorage`, publicado no GitHub Pages. Detalhes técnicos em [docs/DOCUMENTACAO_TECNICA.md](docs/DOCUMENTACAO_TECNICA.md); decisões em [DECISOES.md](DECISOES.md).

## Regras do projeto

- **Interface e textos em português do Brasil**, tom institucional e sério (setor público).
- **Toda regra do processo mora em `src/config/pdss.ts`** (pessoas, etapas, campos, executores, aprovadores, substitutos, trilhas, prazos). Não fixe código de etapa, nome de pessoa ou papel em telas ou no motor.
- **O motor (`src/lib/fluxo.ts`) é feito de funções puras**: recebem a demanda e devolvem uma cópia nova. Toda ação registra evento na auditoria, que só recebe acréscimos — nunca edite nem apague eventos.
- **Textos de etapa seguem o Kit PDSS v0.1** (nomes, campos, critérios, "Execução" e "Aprovação"). Se mudar algo que diverge do kit, registre em `DECISOES.md`.
- **Dados de demonstração são fictícios** e gerados executando o próprio motor (`src/data/seed.ts`). Não use nomes reais além dos primeiros nomes já existentes.
- **Não registre senhas, tokens ou chaves** em código, dados de exemplo ou documentação.

## Visual (identidade COMURG)

- Use as cores e utilitários que já existem em `src/index.css` (`verde`, `verde-escuro`, `laranja`, `azul`, `ouro`, `btn-primario`, `cartao`, `campo`…) e os componentes de `src/components/comuns.tsx`. Não invente cores fora da paleta oficial.
- Fonte DM Sans (já em `src/assets/fonts`). Logotipo só pelos arquivos oficiais em `public/logos`; nunca desenhe a marca com texto.
- Cores de status vêm de `src/lib/ui.ts` e devem ser as mesmas em todo o sistema.

## Caminhos e publicação

- O site roda em `/comurg_controle_demanda/` no GitHub Pages. Arquivos de `public/` devem ser referenciados com `import.meta.env.BASE_URL` (ex.: `` `${import.meta.env.BASE_URL}logos/horizontal.svg` ``), nunca com `/` fixo.
- Cada push na `main` publica o site (`.github/workflows/pages.yml`).
- **Não migrar para Supabase/Netlify nem publicar em outro lugar sem pedido explícito** — isso depende de aprovação da gestão.

## Antes de concluir uma alteração

```powershell
npm run build
npm run teste:fluxo
```

Se mudar o formato dos dados salvos (`src/data/types.ts`), aumente `VERSAO_ESQUEMA` em `src/data/repository.ts`. Registre mudanças visíveis no [CHANGELOG.md](CHANGELOG.md) e decisões novas no `DECISOES.md`.

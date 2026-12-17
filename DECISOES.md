# Decisões tomadas no MVP

Registro das decisões tomadas durante a construção, onde a especificação não definia o comportamento. Formato: **o quê**, **por quê**, **alternativa descartada**.

## Identidade visual

1. **Cores e fonte oficiais da COMURG em vez do azul #1F4E79.**
   Por quê: havia no ambiente o manual de identidade visual da COMURG (Resolução nº 9/2026); a especificação manda usá-lo quando existir. Cor principal verde #0F870D, apoio #005F27, fonte DM Sans, faixa de cores no topo e logotipo oficial (SVG).
   Descartada: azul #1F4E79 genérico.
2. **Cores de status**: cinza (não iniciada), azul #3E4095 da paleta (em preenchimento), âmbar #F2A13F (aguardando), verde #0F870D (aprovada), vermelho (devolvida/bloqueada), contorno cinza tracejado (não aplicável).
   Por quê: a especificação fixa a semântica; usamos as cores da paleta onde coincidem. O vermelho não está na paleta oficial, mas é necessário para "devolvida/bloqueada" e fica restrito a status.
   Descartada: roxo para "não aplicável" (o azul da paleta já é arroxeado e causaria confusão com "em preenchimento").

## Stack

3. **Zustand** para estado global, com persistência manual via `Repository` (interface em `src/data/repository.ts`).
   Por quê: simples, sem boilerplate, e a interface permite trocar `localStorage` por Supabase sem mexer nas telas.
   Descartada: Context API (mais código) e `persist` middleware do Zustand (acoplaria ao localStorage).
4. **Tailwind CSS v4** (plugin do Vite) e **React Router v7**. Sem biblioteca de gráficos: as barras do painel são HTML/CSS.
   Por quê: menos dependências e gráficos simples bastam para o MVP.

## Regras do fluxo

5. **Natureza da demanda** (técnica/executiva ou área de negócio) escolhida no cadastro define o aprovador das etapas 01 e 02: Rafael (GTE) ou Regilson (negócio).
   Por quê: a especificação diz "Rafael ou Regilson" sem critério de escolha.
   Descartada: deixar qualquer um dos dois aprovar (perde rastreabilidade de quem é o responsável).
6. **Cadeia de substitutos para a segregação** (proposta): Vitor → Rodrigo (minuta); Rodrigo → Vitor → Rafael; TI Comurg → Vitor → Rodrigo; Rafael ↔ Regilson; último recurso: Rafael.
   Por quê: a regra "ninguém aprova o próprio registro" precisa de substituto em todos os casos, não só Vitor. Ex.: na PDSS-18 de rede, a TI Comurg executa e aprovaria; na PDSS-17 de risco alto aberta por quem aprova.
   Descartada: bloquear a etapa sem aprovador possível.
7. **"Rodrigo se Vitor desenvolveu" (PDSS-11)** = Vitor não aprova a autorização de publicação se executou a PDSS-06 (plano de desenvolvimento).
   Por quê: é a etapa que registra quem desenvolve.
8. **Revisor independente (PDSS-07)**: qualquer um entre Yuri, Natanael, Rodrigo e Vitor, **exceto** quem executou a PDSS-06.
   Por quê: concretiza "revisor independente" com a informação disponível.
9. **Instrutor da publicação (PDSS-11, "a definir")**: o MVP permite Abner ou Rodrigo, com selo "Responsável a definir".
   Descartada: deixar a etapa sem executor (travaria todas as trilhas).
10. **PDSS-09**: executores Yuri, Natanael **e o solicitante** (para a manifestação de aceite, proposta).
11. **PDSS-17, criticidade**: no MVP, "criticidade alta" = demanda de **risco Alto**; o aprovador passa a ser Rafael ou Regilson (pela natureza).
    Descartada: campo de criticidade separado (duplicaria a classificação de risco).
12. **PDSS-18**: se quem registra é a TI Comurg (incidente de rede), o aprovador base é a TI Comurg — e, pela segregação, passa a Vitor. Se é Abner (ambiente), aprova Vitor. Campo "Exige correção de software?" (sim/não): ao aprovar com "sim", abre automaticamente uma demanda de Correção vinculada.
13. **"Não aplicável" proibido nas etapas 10 e 11** — proposta de ajuste à minuta, conforme a especificação. O botão aparece desabilitado com "Etapa obrigatória — não pode ser dispensada".
14. **Quem marca "Não aplicável"**: o aprovador da etapa, com justificativa, a qualquer momento antes da decisão (inclusive sem o executor preencher).
    Por quê: dispensar uma etapa é uma decisão, não um preenchimento.
15. **PDSS-13 bloqueada sem PDSS-11 aprovada**: a regra vale quando a 11 está na trilha. A trilha de **Infraestrutura / rede / DNS (01 → 20 → 13)** não tem 11; nela a publicação segue a aprovação da PDSS-20.
    Por quê: aplicar a regra literalmente travaria toda demanda de infraestrutura.
    Descartada: inserir a 11 na trilha de infraestrutura (alteraria a trilha definida).
    A PDSS-13 aparece como **"Bloqueada"** na linha do tempo enquanto a 11 não estiver aprovada.
16. **Trilha de sistema novo**: 01…12 → 19 → 13 → 14 → 15 → 16 ("19 consolidando no final, antes do 13"). Nas demais trilhas a ordem é a da especificação.
17. **Registro consolidado**: agrupa sempre 03, 06, 07 e 08 num único formulário, no lugar da primeira delas na trilha — mesmo quando a trilha original não tem a 03 (correção), porque o modo deve "preservar requisitos". Regras de executor e aprovador: as da PDSS-06. Só disponível para risco Baixo.
18. **Emergência**: 17 → 10 → 11 → 13; depois de publicada, abre a regularização retroativa (08 → 09 → 12, em sequência) com prazo de **5 dias úteis** contados da aprovação da 13 (proposta, sinalizada na tela). A demanda fica com status "Regularização pendente" até a última etapa retroativa.
19. **Fase de etapas transversais** (para painel e kanban): 17 → fase 1; 18 → fase 7; 19 e 20 → fase 6. Demandas concluídas ficam fora do kanban por padrão (há a opção "Mostrar concluídas").
    Por quê: o kanban tem 7 colunas, uma por fase.
20. **Demanda parada**: a etapa atual não muda há mais de 5 dias (desde a liberação, envio ou devolução).
21. **Responsável padrão** de cada etapa: o primeiro executor configurado (ou quem já executou antes, ou quem registrou a demanda, se puder executar a 01). Outro executor permitido pode **assumir** a etapa (evento de auditoria).
22. **Versão do registro**: conta os envios para aprovação (v1, v2…). Antes do primeiro envio, "Rascunho".
23. **"Salvar rascunho"** também gera evento de auditoria (toda ação é registrada).
24. **Campos pré-preenchidos** com os dados do cadastro (problema atual e área na 01; sistema na 17, 18 e 20), configurados em `CAMPOS_PREENCHIDOS_NO_REGISTRO`.
25. **DPO removido.** A proposta de consultar José (DPO) nas etapas 03, 10 e 18 foi retirada do MVP a pedido. O campo "Envolve dados pessoais" continua no cadastro, só como informação da demanda.
26. **Matriz RACI**: R/A/C/I estáticos por etapa em `src/config/pdss.ts`. Destaque laranja para quem tem 8 ou mais "A" (Vitor). Itens C/I que a especificação não detalha foram inferidos das descrições (ex.: PDSS-20 informa Vitor e Abner; PDSS-09 consulta o solicitante).

## Dados de demonstração

27. **8 demandas**, geradas executando o próprio motor com datas retroativas, para que a auditoria seja coerente. A demanda de sistema novo aguardando a 08 é também a "parada há 9 dias com Vitor" (dois itens da lista da especificação na mesma demanda, para ficar em 8).
28. As datas são relativas ao momento em que os dados são carregados (ou restaurados), para que "parada há 9 dias" e "prazo vencendo" continuem verdadeiros em qualquer dia da apresentação.
29. Nomes de pessoas: só os primeiros nomes da especificação. Sistemas e textos são fictícios.

## Impressão

30. **Rota própria** `/demandas/:id/etapas/:etapaId/imprimir` sem o menu do sistema, no layout do documento (logotipo, "COMURG / ENGENHARIA DE SOFTWARE", "PDSS-XX | Nome", rodapé "PDSS-XX • v0.1 | Minuta para validação"), com CSS de impressão A4. O PDF sai pelo navegador.
    Descartada: geração de PDF por biblioteca (desnecessária no MVP).

## Verificação

31. Criado `npm run teste:fluxo` (Node + Vite SSR, sem dependência nova), que percorre todas as trilhas trocando de usuário e confere segregação, bloqueio 11 → 13, dispensa proibida em 10/11, devolução sem motivo, correção vinculada e regularização de emergência.

## Conferência com o Kit PDSS (PDSS-00 a PDSS-20, v0.1)

32. **Conferência automática** dos 20 documentos contra `src/config/pdss.ts`: nomes, campos (na ordem), critérios de conclusão, colunas da PDSS-19 e catálogo do PDSS-00 conferem. Os textos de Execução e Aprovação foram ajustados para a redação exata dos documentos (06, 07, 09, 11, 12, 17, 18, 20).
33. **PDSS-00, seção 1** — "Quando Vitor desenvolve, Rodrigo assume a aprovação técnica do desenvolvimento e da publicação": além da 06 (segregação) e da 11, a aprovação da **07 (revisão)** e da **13 (publicação)** também passa a Rodrigo quando Vitor executou a PDSS-06.
34. **Fases** com os nomes e descrições do PDSS-00 (a fase 2 é "Refinar requisitos e arquitetura").
35. **PDSS-17**: a aprovação aparece como no documento ("Conforme fase e natureza da mudança"); a regra provisória do MVP (Vitor; Rafael/Regilson se risco Alto) aparece separada, com o selo "Regra do MVP".
36. **PDSS-18**: o campo "Exige correção de software?" não está no modelo; fica marcado como "Campo do sistema" e não sai na impressão.
37. **Layout do documento** na tela e na impressão: cabeçalho "COMURG / ENGENHARIA DE SOFTWARE / PROPOSTA", rótulos "Execução" e "Aprovação", seção "Registro e evidências", "Não aplicável (justificar)", "Justificativa / evidências vinculadas" e "Aprovador / data".
38. **Divergências mantidas de propósito** (vêm da especificação do MVP, não do kit): "Não aplicável" proibido nas etapas 10 e 11 (o kit permite em todas); prazo de regularização de 5 dias úteis (o kit diz "a definir"); trilhas por tipo de demanda e os tipos Incidente, Infraestrutura e Emergência (o kit não define trilhas); registro consolidado restrito a risco Baixo (o kit diz "demandas simples").
39. **Não verificável**: o PDSS-00 cita a fonte "matriz-raci-atualizada(1).html", que não veio no kit. Os papéis C e I da Matriz RACI continuam inferidos e precisam ser conferidos com essa matriz.

## Ajustes pedidos em 14/12/2026

40. **Solicitante genérico**: "Maria – Diretoria Operacional" virou "Solicitante" (área demandante). Nas demandas, o solicitante aparece como "Solicitante — <área>".
41. **Origem interna/terceiro retirada**: saiu o passo "Origem" do cadastro, o filtro e a coluna da lista e o rótulo "Evidência entregue pelo fornecedor" nas etapas 03 a 08. A demanda de integração da demonstração passou a ser interna. O formato dos dados mudou (versão 2): dados salvos no navegador em versão anterior são substituídos pelos de demonstração.
42. **Trilha editável na prévia**: no cadastro, a trilha padrão do tipo pode ser alterada — incluir qualquer uma das 20 etapas, retirar e reordenar. Regras, lidas da configuração:
    - não pode ficar vazia nem repetir etapa;
    - etapas não dispensáveis da trilha padrão (10 e 11) não podem ser retiradas — retirar seria dispensar sem justificativa;
    - uma etapa exigida (11) tem de vir antes da que depende dela (13);
    - incluir a 13 numa trilha que não tinha nem a 11 nem a 13 gera só um aviso.
    As etapas de regularização da emergência ficam fixas. A demanda ganha o selo "Trilha personalizada" e a auditoria registra a trilha padrão, a usada e o que foi retirado ou incluído.
    Descartada: editar a trilha depois de criada a demanda (exigiria regras para etapas já aprovadas).

## Melhorias de 16/12/2026

43. **Envio com campos vazios.** O motor recusa enviar para aprovação uma etapa sem nenhum campo do registro preenchido (campos de controle do sistema e sim/não não contam; a tabela da PDSS-19 conta se tiver linhas). Com alguns campos vazios, a tela lista quais são e pede confirmação; o aprovador vê o aviso "enviado com N campo(s) vazio(s)".
    Descartada: tornar todos os campos obrigatórios — o kit não diz quais são, e há campos que não se aplicam a toda demanda (o executor pode escrever "não se aplica" e o motivo).
44. **Prazo vencido.** O prazo de regularização passa a ter três situações, por dia de calendário: no prazo, vencendo (até 1 dia, `DIAS_ALERTA_PRAZO`) e vencido ("Vencido há N dias", em vermelho). Aparece no detalhe, no formulário da etapa, em Minhas pendências, na lista "Paradas há mais tempo" e no cartão de emergências do Painel.
45. **Cancelar demanda (proposta).** O kit só prevê Aprovado, Devolvido e Não aplicável; não há como encerrar uma demanda recusada. O MVP propõe o status **Cancelada**: o patrocinador da demanda (Rafael ou Regilson, quem aprova a 01 e a 02) cancela com justificativa obrigatória, registrada na auditoria. Depois disso nenhuma etapa pode ser preenchida, decidida ou assumida, e a demanda sai dos indicadores de "em andamento" e "parada". Está nas decisões pendentes da tela Processo.
    Descartada: permitir a Vitor cancelar (é executor em várias etapas e já concentra aprovações); reabrir demanda cancelada (fora do escopo do MVP).
46. **Exportar e importar dados.** Como os dados ficam no navegador, a barra lateral ganhou "Exportar dados" (arquivo JSON) e "Importar dados" (substitui os atuais, com confirmação e validação do arquivo). Serve para levar cenários entre computadores e guardar o estado antes de apresentações.

47. **Painel por perfil.** Rafael, Regilson e Vitor (gestão e liderança, `PERFIS_VISAO_GERAL`) abrem o Painel na visão geral; os demais abrem em "Minhas demandas": as que a pessoa registrou, em que já agiu (auditoria), em que está com a pendência ou cuja etapa atual pode executar ou aprovar. Um seletor troca para "Todas", e os cartões levam à lista de Demandas com o mesmo filtro (`?minhas=1`). É só visualização: no MVP qualquer pessoa troca de perfil, e restringir acesso de verdade depende de login (Supabase).
    Descartada: filtrar a lista de Demandas e o detalhe por perfil — sem login seria só aparência de restrição, e atrapalharia a demonstração.

48. **Alerta de cobrança (proposta).** Em "Paradas há mais tempo" (Painel), clicar na demanda abre um resumo (etapa, com quem está, há quantos dias, prazo, últimas movimentações) e, quando cabe, o envio de um alerta ao responsável atual. Regras em `pdss.ts`:
    - só para demanda parada há mais de `DIAS_PARADA` dias ou com prazo de regularização vencendo/vencido;
    - só Rafael, Regilson e Vitor enviam (`PODEM_ENVIAR_ALERTA`), e ninguém alerta a si mesmo;
    - intervalo mínimo de `INTERVALO_MINIMO_ALERTA_HORAS` (24 h) entre alertas da mesma demanda para a mesma pessoa.
    O alerta é simulado: aparece em "Minhas pendências" do destinatário (conta no número do menu) até ser marcado como lido, e o envio e a leitura vão para a auditoria. E-mail fica para a versão com backend. O alerta não muda a contagem de "parada há N dias", que segue a última movimentação da etapa.
    Descartada: qualquer pessoa poder alertar (viraria ruído) e alerta automático (sem backend não há como agendar).

49. **Ver fluxo e tipos de demanda criados pela equipe (proposta).** No passo "Tipo de demanda", cada card tem "Ver fluxo", que abre as etapas na ordem com fase, execução e aprovação — os números do card são esse fluxo. Um card "Criar novo tipo de demanda" abre um cadastro com nome, descrição, fluxo de partida (um dos 7 tipos do PDSS) e edição das etapas (mesmas regras da trilha personalizada: 10 e 11 não saem, 11 antes da 13). Duas formas de uso:
    - **Recorrente**: salva como modelo, que aparece como card nas próximas demandas e na tela Processo. Só Rafael, Regilson e Vitor (`PODEM_CRIAR_MODELO`) salvam ou excluem modelos; excluir não altera demandas já registradas.
    - **Pontual**: vale só para a demanda em registro; nada fica salvo.
    Nos dois casos a demanda guarda o nome do tipo (`tipoPersonalizado`), que aparece nas telas no lugar do nome do PDSS, e a auditoria registra o tipo usado e o tipo do PDSS de base, que continua definindo as regras (ex.: regularização da emergência). Os modelos vão junto no exportar/importar. Os dados de demonstração trazem um modelo de exemplo ("Melhoria no site institucional").
    Descartada: tipo novo sem fluxo de base — as regras do motor (regularização, obrigatoriedades) dependem de um tipo do PDSS.

50. **Cadastro completo na janela do tipo próprio.** O card passa a se chamar "Criar demanda com tipo próprio" e abre o cadastro completo: (1) dados da demanda, já preenchidos com o passo "Dados básicos"; (2) nome do tipo e fluxo; (3) risco; (4) se a demanda se repete. **Recorrente** salva tudo como modelo — dados de cadastro, nome do tipo, fluxo e risco — e, na próxima vez, clicar no card do modelo abre o mesmo cadastro já preenchido, para ajustar o que mudou (o modelo não é alterado). **Pontual** usa o cadastro só nesta solicitação. Ao continuar, o assistente vai direto para a "Prévia da trilha" com os dados aplicados.
    Descartada: aplicar o modelo direto ao clicar no card, sem mostrar o cadastro — sobrescreveria em silêncio o que foi digitado no primeiro passo.

51. **Retirar etapas na janela "Ver fluxo".** No passo "Tipo de demanda", a janela "Ver fluxo" de cada tipo do PDSS (e do tipo pontual) tem "Retirar etapas para esta demanda": cada etapa ganha "Retirar"/"Devolver", e "Usar este fluxo nesta demanda" aplica o ajuste. Vale só para a demanda em registro — o tipo continua com o fluxo completo — e fica registrado na auditoria como trilha personalizada. As regras são as mesmas da edição na prévia (etapas obrigatórias, 10 e 11, mostram "Não pode sair"; a 11 vem antes da 13). O card do tipo mostra "Ajustado só para esta demanda — sem PDSS-xx". Para reordenar ou incluir etapas, continua valendo a "Prévia da trilha".
    Descartada: permitir retirar etapas de um modelo recorrente pela janela — o modelo é ajustado pelo cadastro completo, para não confundir com a alteração do modelo salvo.

52. **Arrastar no quadro (Demandas → Quadro).** Os cards podem ser arrastados entre as colunas de fase, mas arrastar não pula o processo: soltar abre uma janela com a etapa atual. Para a **frente**: quem executa completa os campos e envia para aprovação (com o mesmo aviso de campos vazios); quem aprova vê o registro e aprova ou devolve; os demais veem com quem a etapa está. Para **trás**: só o aprovador, como **devolução** com motivo. A demanda muda de coluna quando a etapa é aprovada — a coluna continua sendo a fase da etapa atual. Demandas concluídas, canceladas ou com etapa ainda não liberada não são arrastáveis.
    Descartada: mover a demanda direto para a fase de destino — burlaria aprovações, segregação e auditoria.

53. **Responsividade.** Abaixo de 640 px as tabelas largas viram listas de cartões (Painel, Demandas, etapas do detalhe, Prévia da trilha); tabelas de referência (Matriz RACI, catálogo do Processo) continuam rolando para o lado, com a coluna de etapa estreita e fixa. Abaixo de 768 px a barra lateral dá lugar a um cabeçalho com logotipo, ícones e o menu "Dados deste navegador". Em telas de toque o quadro mostra "Dar andamento" no card, porque o arrastar e soltar do navegador não funciona com o dedo. Conferido em 360, 375, 768, 1024 e 1366 px sem estouro de largura.

54. **Quadro: mostrar o caminho.** Como quase toda fase tem mais de uma etapa, um arraste raramente muda o card de coluna — a demanda só muda quando chega a uma etapa da fase de destino. Por decisão do usuário (16/12/2026), em vez de mover o card direto (furaria aprovações), a janela do arraste mostra o **caminho até a fase de destino**: cada etapa que falta, quem preenche ou aprova e onde o card muda de coluna. Depois de enviar ou aprovar, o card guarda o destino (`metaQuadro`, só visual) e mostra **"→ A caminho da fase X · agora: aprovar/preencher PDSS-YY com Fulano · faltam N etapas"**, até chegar; um aviso diz o mesmo logo após a ação.
    Descartadas: mover o card direto marcando as etapas puladas como "Não aplicável"; encadear todas as etapas na mesma janela.

55. **Matriz RACI editável e em vigor.** A tela Matriz RACI passa a ter "Editar matriz" (só Rafael, Regilson e Vitor — `PODEM_EDITAR_RACI`, proposta): em cada célula liga-se ou desliga-se R, A, C e I. Toda etapa precisa de ao menos um R e um A. O sistema usa a matriz em vigor:
    - **R** = quem pode preencher a etapa (a PDSS-07 continua sem o autor da PDSS-06);
    - **A** = quem pode aprovar: a regra do processo escolhe entre os A (ex.: Rafael para demanda técnica, Regilson para negócio); se a escolhida não estiver na matriz, vale o primeiro A. Ninguém aprova o próprio registro: outro A da matriz assume e, sem outro, a cadeia de substitutos;
    - **C** e **I** aparecem no formulário de cada etapa ("Matriz RACI": responsáveis, aprovadores, consultados, informados, com o selo "Alterada pela gestão").
    Só as etapas alteradas são guardadas (o resto segue o Kit). Cada salvamento entra num histórico (quem, quando, o que mudou), e "Restaurar padrão do Kit" volta tudo e também fica registrado. Vale na hora para todas as demandas, inclusive as em andamento; vai junto no exportar/importar; "Restaurar dados de demonstração" volta a matriz ao padrão.
    Descartadas: editar os textos "Execução"/"Aprovação" do Kit (continuam como no documento) e notificar C/I por e-mail (sem backend).

## Bloqueios

Nenhum item ficou bloqueado.

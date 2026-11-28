# Edição Paola e checagem Palanteer — Codex, 28/11/2026

## Paola
Implementação local no worktree, não publicada nesta frente. Catálogo real recebido pela ação casa preserva identificadores do provedor. Organização visual permite concluir edição, ordenar cenas/dispositivos/controles em conjunto por ponteiro (mouse/toque) ou setas, criar e renomear pavimentos/ambientes, ordenar ambos e atribuir ambiente a pavimento e item a ambiente. Dashboard oferece entrada para o mesmo editor.

Persistência no localStorage segregada por SHA-256 do telefone normalizado após autenticação bem-sucedida. Não há sincronização entre aparelhos/servidor neste patch. Sessões já abertas sem identidade de layout permanecem logadas; editor recusa declarar salvamento concluído sem dono de conta. Catálogo não é sintético, itens não são acionados por este editor. Não houve alteração de credencial, fluxo de voz ou backend.

Testes: `node tests/paola-house-editor.test.cjs` PASS (DOM isolado: editar/concluir, ordem mista, reimportação, isolamento de contas, ausência de proprietário, pavimento e associação de ambiente). `node --check` central.js e house-editor.js PASS; `git diff --check` PASS no momento da verificação. Arraste físico no Safari e teste autenticado ponta a ponta NÃO executados (parent reporta ScreenCaptureKit -3811).

## Palanteer
ESTADO/palanteer.md distingue produto Mac da demonstração palanteer-nova. Fonte local ~/palanteer-local somente landing/backend anterior; painel encontrado apenas no snapshot recovered-20261126, explicitamente não implantado/incompleto. GET https://palanteer.uservinci.com/app/ retornou HTTP404 em 28/11/2026 20:35 UTC. Não foi alterado o snapshot nem adicionada autenticação fictícia à demonstração. Edição/persistência do produto real permanece PENDENTE até painel compatível estar disponível. A demonstração usa localStorage compartilhado por navegador sem contas; não comprova requisitos do produto.

## Revisão de persistência e arraste — 28/11
Corrigido conflito entre pavimento antigo do dispositivo/importação e pavimento atual do ambiente: a associação salva do ambiente é a autoridade e sincroniza item.floor antes de persistir; renomear pavimento não o recria na próxima importação. Arraste agora também aceita ambiente sobre pavimento e item sobre ambiente, além da ordenação; seletores e setas acessíveis preservados. O destino de arraste é descartado ao sair do alvo, evitando associação acidental.

Teste DOM ampliado PASS: renomear pavimento + reimportar; associação ambiente/pavimento + reimportar; evento pointerdrop ambiente→pavimento + reimportar; renomear ambiente preservando associação dos itens. Sintaxe e diff-check PASS. Este é teste isolado de código/DOM, não comprovação de interação física Safari. Nada publicado.

# AGENTS.md

## Roteamento de Tarefas (T3 Code)

Aplique estas regras **somente quando a ferramenta `delegate_task` estiver disponível** (T3 Code). Se não estiver disponível, execute a tarefa diretamente.

### 1. O que o modelo principal deve fazer diretamente
- Brainstorm, ideação, design, arquitetura e planejamento.
- Explicações, análise de código e tomada de decisões técnicas.
- Edições pequenas ou cirúrgicas (ex.: ajustes pontuais em 1 arquivo ou poucas linhas).
- Revisão final do trabalho entregue pelo subagente.

### 2. O que delegar automaticamente para o subagente
Delegue tarefas que consomem muitos tokens ou envolvam trabalho braçal bem definido, como:
- Implementar features ou módulos completos a partir de um plano/design.
- Editar múltiplos arquivos, gerar boilerplate ou fazer refatorações amplas.
- Escrever e executar baterias de testes, lint ou correções repetitivas.

**Configuração obrigatória do subagente (`delegate_task`):**
- `providerInstanceId`: `"opencode"`
- `model`: `"opencode-go/deepseek-v4.1-flash"`
- `options`: `{ "variant": "max" }`

### 3. Como instruir o subagente
Como o subagente não tem acesso ao histórico desta conversa, o brief deve sempre incluir:
- Objetivo claro e escopo exato do que implementar ou alterar.
- Caminhos dos arquivos relevantes e convenções importantes decididas no chat.
- Critérios de aceite e comandos de verificação que o subagente deve rodar (testes, lint, build/typecheck) antes de responder.

### 4. Revisão e fallback
- Quando o subagente terminar, revise o resumo e o diff por cima para confirmar se atende ao combinado e se as verificações passaram.
- Corrija diretamente pequenos ajustes encontrados na revisão (não abra um novo subagente para detalhes mínimos).
- Se o provedor/modelo do subagente estiver indisponível ou falhar, avise antes de assumir a tarefa diretamente ou trocar de modelo.

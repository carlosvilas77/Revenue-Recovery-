# Revenue Recovery — frontend

Aplicação React + TypeScript + Vite. Requer Node.js 20.19+ ou 22.12+.

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Para verificar: `npm run build` e `npm test`. O teste usa respostas HTTP simuladas e não valida o banco real.

## Configuração

O arquivo `.env.example` define:

```env
VITE_API_URL=http://localhost:3000/api/v1
VITE_USE_MOCKS=false
```

Reinicie o Vite depois de alterar `.env`. A API real é o padrão: somente o valor literal `true` ativa demonstração. Um `.env` local existente pode sobrescrever o exemplo; confira-o antes de testar a API. No modo real não há fallback para dados fictícios.

A API usa cookies HttpOnly e o cliente envia `credentials: include`; configure `FRONTEND_URL` no backend para a origem exata do Vite. Não é necessário expor chaves do Supabase. A sessão é confirmada em `/auth/me`, sem token no navegador; o servidor não oferece renovação. A API deve ter migrations aplicadas e usuário, organização e vínculo ativos.

Para demonstração, defina explicitamente `VITE_USE_MOCKS=true` e reinicie o Vite. Qualquer e-mail válido e senha preenchida permitem entrar. Os dados fictícios ficam na chave `revenue-recovery-demo-v1` do localStorage e a indicação de sessão de demonstração no sessionStorage. O CSV demonstrativo aceita campos simples separados por vírgulas, sem aspas ou vírgulas internas; essa simulação não reproduz todas as validações do backend.

## Limitações do contrato

O cadastro legado não cria organização ou vínculo automaticamente. Gestão de membros, convites, recuperação de senha e integrações externas ainda não têm endpoints disponíveis. O texto de responsável não transfere acesso. O servidor define o número da proposta.

A importação real envia `multipart/form-data` com campo `file` e apresenta o relatório devolvido. O processamento pode salvar apenas parte das linhas, inclusive quando ocorre erro: confira os dados antes de repetir.

Dashboard e relatórios apresentam apenas os dados acessíveis carregados. Dados de recuperação, período, evolução temporal e fechamento não estão disponíveis; não são inferidos da data da última atividade. As listagens são arrays diretos e a API rejeita mais de 1.000 registros; falhas bloqueiam a apresentação dos totais. As regras podem ser consultadas, mas sua execução ainda depende do backend; apenas perfis autorizados podem salvá-las.

## Primeira organização

Com `VITE_USE_MOCKS=false`, entre com uma conta existente. Se a consulta comercial retornar 403, a tela mantém a mensagem do servidor e oferece a opção **Criar primeira organização**; um 403 também pode indicar vínculo ou perfil sem autorização. Informe o nome e confirme. O servidor cria o vínculo OWNER e o frontend recarrega os dados. Em caso de 409, tente carregar os dados ou verifique o vínculo existente; não há seleção de organizações.

A migration `002_create_organization.sql` deve estar aplicada no Supabase correto antes do teste real. A aplicação não executa migrations. Ao atualizar a página, a sessão é verificada novamente; `/auth/me` não informa nome ou perfil da organização. No modo demonstração já existe uma organização fictícia.

## Exclusão e organizações

Em Leads, Tarefas e Propostas, use **Excluir** e confirme a operação. Excluir um lead é permanente e também remove suas tarefas, propostas e atividades vinculadas. No modo de demonstração, a exclusão altera apenas os dados locais. No modo real, a operação depende da API e das restrições da migration aplicadas no banco.

O nome da organização atual é consultado na API. Em **Configurações → Organizações**, são exibidos os vínculos e seus estados, inclusive inativos. Não há seleção ou troca de organização. Em caso de erro ao carregar os dados comerciais, os vínculos também podem ser consultados pela tela de erro. A criação da primeira organização continua disponível nesse fluxo quando cabível.

## Convites de organização

O sino no topo consulta convites recebidos para o e-mail da sessão e informa a quantidade somente quando a consulta tem sucesso. A caixa continua acessível mesmo se os dados comerciais falharem. O usuário pode aceitar ou recusar; após aceitar, a aplicação atualiza a organização e tenta recarregar o CRM. A API ainda não permite alternar entre organizações, portanto aceitar outro convite pode resultar em `409` se a conta já tiver vínculo ativo.

Em **Configurações → Usuários**, OWNER e ADMIN podem convidar um e-mail com perfil Usuário ou Administrador e cancelar convites pendentes. O backend não envia e-mail nem expõe token: o convidado precisa entrar na plataforma com o mesmo e-mail e consultar o sino. No modo demonstração, a caixa é vazia e as operações de convite não são simuladas.

Na mesma aba, OWNER e ADMIN consultam os membros ativos e inativos, com paginação, e podem administrar papéis/remover vínculos segundo suas permissões. Remover um vínculo tira o acesso à organização, mas não apaga a conta global. As mudanças são confirmadas pelo backend e a lista/contadores são recarregados após cada ação.

Para habilitar convites no ambiente real, aplique manualmente as migrations `003_organization_management.sql` e `004_in_platform_invitations.sql` no projeto Supabase usado pelo backend, após as migrations 001 e 002. O frontend não aplica migrations nem valida persistência real por conta própria.

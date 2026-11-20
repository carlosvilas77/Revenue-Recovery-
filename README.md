# Revenue Recovery — frontend

Aplicação React + TypeScript + Vite para gestão comercial. Requer Node.js 20.19+ ou 22.12+.

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

No PowerShell, use `Copy-Item .env.example .env`. Acesse o endereço exibido pelo Vite. Para verificar tipos e gerar a versão de produção, execute `npm run build`.

## Modos de dados

Com `VITE_USE_MOCKS=true`, entre com qualquer e-mail e senha. Os dados de demonstração são armazenados no localStorage do navegador; removendo a chave `revenue-recovery-demo-v1` a base inicial é restaurada. A sessão de demonstração usa sessionStorage. O CSV de demonstração aceita cabeçalhos simples separados por vírgula: `nome,empresa,telefone,email,valor,responsavel` (sem campos com vírgulas ou aspas). A importação real envia o arquivo ao backend.

Com `VITE_USE_MOCKS=false`, configure `VITE_API_URL` e disponibilize o backend; não há fallback para dados fictícios. As requisições usam cookies com `credentials: include`. O backend deve permitir credenciais e a origem do frontend no CORS. Os serviços esperam respostas JSON diretas, incluindo arrays para listagens; adapte o contrato caso a API use envelopes ou paginação. A edição de propostas pressupõe `PATCH /proposals/:id`.

Os indicadores são calculados a partir da base carregada. Não há histórico suficiente para calcular evolução temporal, tempo médio de fechamento, motivos de perda ou receita atribuída à recuperação; estes dados precisam ser fornecidos pelo backend. Os seletores de período são visuais e ainda não filtram os dados. Integrações externas e seções de configuração além das regras estão sinalizadas como futuras. As regras são armazenadas, mas sua execução depende do backend.

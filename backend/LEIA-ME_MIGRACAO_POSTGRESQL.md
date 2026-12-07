# Meu Dinheiro — backend migrado para PostgreSQL

Este pacote é uma refatoração do backend enviado em 17/11/2026. O React/Vite continua usando as mesmas URLs da API. **Não mistura MySQL e PostgreSQL:** a dependência `mysql2` foi removida; o acesso ao banco agora usa `pg` (node-postgres).

## Antes de substituir

1. Faça cópia da pasta `backend` antiga **e do banco MySQL**, especialmente se houver lançamentos reais.
2. Não execute `sql/esquema_postgresql_TESTES_APAGA_SCHEMA.sql` se o PostgreSQL já contiver dados que deseje preservar: ele apaga e recria todo o schema `public` do banco `meu_dinheiro`.
3. Os arquivos do backend **não transferem os registros existentes** do MySQL para o PostgreSQL. Se deseja manter seus dados, precisará de uma migração de dados separada.
4. O ZIP **não contém o arquivo `.env` original** para evitar expor sua senha do banco e seu segredo de sessão. Preserve-o separadamente.

## Instalação no Windows (PowerShell)

1. Pare os processos do backend antigo, inclusive os iniciados pelo seu `.vbs`, para evitar conflito na porta 3000.
2. Substitua a pasta `backend` pela pasta `backend` extraída deste ZIP (ou substitua o conteúdo dela).
3. Crie ou atualize `backend/.env` usando `.env.example` como referência. Use, no mínimo:

   ```dotenv
   BANCO_HOST=localhost
   BANCO_PORTA=5432
   BANCO_USUARIO=postgres
   BANCO_SENHA=SUA_SENHA_REAL_DO_POSTGRES
   BANCO_NOME=meu_dinheiro
   BANCO_CONEXOES=10
   BANCO_FUSO=America/Bahia
   BANCO_SSL=false

   PORTA=3000
   ORIGEM_FRONTEND=http://meusistema.local:8080
   SEGREDO_SESSAO=SEU_SEGREDO_ALEATORIO_DE_32_OU_MAIS_CARACTERES
   HORAS_DE_SESSAO=8
   COOKIE_SEGURO=false
   ```

   Recomenda-se criar um **novo** `SEGREDO_SESSAO` ao começar com um banco vazio. Não use a frase ilustrativa acima como segredo real. O login anterior precisará ser feito novamente.
4. Se o PostgreSQL ainda não tiver as 20 tabelas, crie o banco `meu_dinheiro` no pgAdmin e execute, **somente no banco novo/vazio**, `sql/esquema_postgresql_TESTES_APAGA_SCHEMA.sql`.
5. No Query Tool do banco `meu_dinheiro`, execute `sql/categorias_iniciais_postgresql.sql` **uma vez ou mais**; ele pode ser reaplicado sem duplicar as categorias. Inclui as 11 categorias usadas no frontend e `Encargos financeiros` para o Pix no crédito.
6. Abra o PowerShell:

   ```powershell
   cd "C:\CAMINHO\DO\SEU\PROJETO\backend"
   npm install
   npm test
   npm run verificar-banco
   npm start
   ```

   `npm install` gera `package-lock.json` atualizado com `pg`; o ZIP não inclui o lock antigo do MySQL. Se houver conflito de dependências após substituir, apague a pasta `node_modules` do backend e execute `npm install` novamente.
7. Teste `http://meusistema.local:3000/api/saude`. Se receber `{"status":"ok","banco":"conectado"}`, a API conectou ao PostgreSQL.
8. Abra o frontend já existente em `http://meusistema.local:8080` ou pelo inicializador `.vbs`, se o backend iniciar normalmente. Cadastre usuário se o PostgreSQL estiver vazio.

## Arquitetura da migração

- `db.js`: pool PostgreSQL (`pg`), transações por conexão, timezone e parser de datas. Configuração por variáveis de ambiente.
- `consultasPostgres.js`: adapta **somente** o contrato de consultas existente: transforma placeholders `?` em `$1`, `$2` etc. sem interpolar valores; utiliza `INSERT ... RETURNING id` para que as rotas continuem recebendo `insertId`; em `UPDATE`/`DELETE`, usa `rowCount` como `affectedRows`. A biblioteca `mysql2` não é mais usada.
- Rotas: SQL adaptado para PostgreSQL (`TO_CHAR`, `CURRENT_DATE`, `INTERVAL`, `ON CONFLICT`), aliases camelCase entre aspas, novos códigos de erro `23505` e `P0001`.
- `rotas/financeiro.js`: corrigida a rota de fechamento de fatura que fazia referência a variáveis não definidas; correção da soma do valor já pago (NUMERIC do PostgreSQL retorna texto); proteção de repetição de pagamento por chave.
- `rotas/dividas.js`: `CALL` da procedure e atualização do status da dívida agora executam na **mesma transação**; a procedure PostgreSQL não faz `COMMIT` interno.
- `scripts/verificarBanco.js`: verifica as 20 tabelas e executa testes reais de pagamentos, triggers e dívidas dentro de transação com rollback — sem persistir os dados de teste.
- `testes/*.test.js`: testes automatizados sem PostgreSQL do adaptador SQL e da lógica de parcelas.
- Não alterado: endpoints `/api/auth`, `/api/lancamentos`, `/api/resumo`, `/api/reserva`, `/api/metas`, `/api/dividas`, `/api/financeiro`; nomes e contratos JSON de resposta existentes.

## Verificações adicionais recomendadas

- Cadastro, login, logout e sessão com cookie.
- Lançamento único Pix/Dinheiro, lançamento parcelado e fixo.
- Compra no cartão, antecipação e pagamento parcial/integral de faturas.
- Pix no crédito: crédito na conta não é receita; encargos aparecem como despesa.
- Reserva, metas, dívida com juros e quitação.
- Resumo: entrada bancária não deve criar saída automaticamente.
- Execução dos testes SQL opcionais `sql/testes_regressao_postgresql.sql` (usa rollback).

## O que foi e o que não foi validado

- **Validado nesta preparação:** sintaxe JavaScript (`node --check`) dos arquivos, testes unitários da conversão de consultas, inspeção estática dos parâmetros de 119 chamadas SQL e ausência de comandos MySQL exclusivos nas rotas.
- **Não validado aqui:** execução contra um servidor PostgreSQL real, instalação online de `pg`, nem testes completos do React com dados reais. Execute `npm run verificar-banco` e valide as telas antes de abandonar o backup MySQL.

## Solução de problemas

- `ECONNREFUSED` em 5432: PostgreSQL desligado, porta errada ou host incorreto.
- `28P01`: usuário/senha PostgreSQL incorretos.
- `3D000`: `BANCO_NOME` aponta para banco inexistente.
- `42P01`: falta uma tabela — execute o schema inicial **somente se o banco estiver vazio**.
- `23505`: registro duplicado (ex.: e-mail, tag, chave de pagamento).
- `P0001`: uma trigger/procedure recusou a operação por regra de negócio.
- `Categoria não encontrada`: aplique `sql/categorias_iniciais_postgresql.sql` e confira se o PostgreSQL contém as categorias do frontend.
- `EADDRINUSE`: a porta 3000 já está sendo usada pelo backend antigo ou por outra aplicação.

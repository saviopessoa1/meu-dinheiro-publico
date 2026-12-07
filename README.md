# Meu Dinheiro 💰

Sistema **full stack de controle financeiro pessoal**, desenvolvido com **React, Vite, Node.js, Express e PostgreSQL**. Permite acompanhar receitas, despesas, contas bancárias, cartões de crédito, faturas, dívidas, metas e reserva de emergência.

> [!IMPORTANT]
> **Projeto em desenvolvimento ativo.** As funcionalidades estão em evolução e a interface está passando por uma reformulação visual gradual. Por isso, algumas telas ainda têm estilos diferentes. O repositório não representa um produto finalizado nem um serviço hospedado pronto para uso público.

## Funcionalidades

| Módulo | Recursos |
|---|---|
| Resumo | Entradas, saídas, saldo, gastos por categoria, simulação e regra 50/30/20 |
| Lançamentos | Cadastro, edição e consulta de receitas e despesas; recorrência, parcelamento, pagamentos e filtros |
| Financeiro | Contas bancárias, cartões de crédito, acompanhamento de faturas e pagamentos |
| Dívidas | Registro, acompanhamento de saldo, amortizações e estratégias de quitação |
| Metas e reserva | Objetivos financeiros, aportes e reserva de emergência |
| Autenticação | Cadastro, login, sessão por cookie e proteção das rotas |
| Como usar | Orientações de utilização do sistema |

## Tecnologias

- **Frontend:** React, Vite, Tailwind CSS e JavaScript.
- **Backend:** Node.js, Express, autenticação com cookie HttpOnly e validações de entrada.
- **Banco de dados:** PostgreSQL com consultas parametrizadas.
- **Testes:** `node --test` para consultas PostgreSQL.

## Organização do projeto

```text
meu-dinheiro/
├── Banco de Dados/
│   ├── meu_dinheiro.sql                 # ATENÇÃO: recria o schema public
│   └── insert_meu_dinheiro.sql         # categorias iniciais
├── backend/
│   ├── rotas/                           # API de cada módulo
│   ├── sql/                             # scripts auxiliares e de testes
│   ├── testes/                          # testes automatizados
│   ├── .env.example
│   └── server.js
├── frontend/
│   ├── src/                             # páginas, componentes, serviços e estilos
│   ├── .env.example
│   └── vite.config.js
├── MeuDinheiro.vbs                     # inicialização local opcional no Windows
├── iniciar_app.bat                      # inicialização local alternativa
└── README.md
```

## Executar localmente

**Pré-requisitos:** Node.js compatível com as versões de Vite/ESLint especificadas em `frontend/package.json`, npm e PostgreSQL instalado e rodando.

### 1. Configure o banco

Crie no PostgreSQL um banco vazio chamado `meu_dinheiro`. **Somente para instalação nova ou banco de testes**, execute `Banco de Dados/meu_dinheiro.sql` conectado a esse banco. O script faz `DROP SCHEMA IF EXISTS public CASCADE`: **ele apaga tabelas e dados existentes**. **Nunca execute em banco com informações que deseja preservar.** O script exige suporte a ICU.

Em uma instalação nova, execute depois `Banco de Dados/insert_meu_dinheiro.sql` para as categorias iniciais. Não há necessidade de usar os arquivos `backend/sql/*TESTES*` para iniciar normalmente.

### 2. Configure o backend

No PowerShell, na raiz do repositório:

```powershell
Copy-Item backend/.env.example backend/.env
```

Edite `backend/.env` com os dados da **sua própria instalação PostgreSQL**, `BANCO_NOME=meu_dinheiro`, uma senha de banco válida e um **SEGREDO_SESSAO novo e aleatório de pelo menos 32 caracteres**. O arquivo real `.env` fica fora do Git.

```powershell
cd backend
npm ci
npm start
```

O backend usa a porta `3000`, salvo configuração diferente em `.env`. Para testar a API e a conexão com o banco, acesse `http://meusistema.local:3000/api/saude`.

### 3. Configure o frontend

Em **outro terminal**, na raiz do repositório:

```powershell
Copy-Item frontend/.env.example frontend/.env
cd frontend
npm ci
npm run dev
```

O frontend está configurado para a porta **8080** e para o domínio local `meusistema.local`.

### 4. Configure o endereço local no Windows

No arquivo `C:\Windows\System32\drivers\etc\hosts` (editor como administrador), configure:

```text
127.0.0.1 meusistema.local
```

Depois acesse **http://meusistema.local:8080**. Este endereço é local: não publica a aplicação na internet.

### Inicialização opcional por script (Windows)

`MeuDinheiro.vbs` inicia backend e frontend ocultos, verifica a disponibilidade dos serviços e abre o Edge em modo aplicativo. Se ocorrer problema, consulte os logs `backend-inicializacao.log` e `frontend-inicializacao.log`, ignorados pelo Git. O script **não encerra outros processos Node.js** ao fechar o Edge; para finalizar os servidores, encerre somente os processos correspondentes a este projeto.

## Desenvolvimento e identidade visual

A identidade visual está sendo atualizada gradualmente, com uma linguagem de alto contraste, tipografia marcante e componentes reutilizáveis. Algumas páginas ainda seguem versões anteriores; as diferenças de aparência são esperadas durante essa transição.

## Segurança e privacidade

- **Nunca publique** `backend/.env`, `frontend/.env`, bancos de dados com informações reais ou backups.
- Os arquivos `.env.example` contêm somente valores de exemplo; substitua-os localmente.
- **Cada cadastro cria uma conta de usuário nova:** não há apropriação automática da conta de teste.
- Esta é uma aplicação em desenvolvimento para ambiente local. Antes de hospedá-la publicamente, revise HTTPS, cookies seguros, implantação, banco, backups e testes de segurança.
- **Histórico Git:** retirar um segredo de um commit novo não o remove de commits anteriores. Revogue qualquer credencial antiga que tenha sido exposta e, se necessário, saneie o histórico antes de torná-lo público.

## Testes

```powershell
cd backend
npm test
```

## Aviso

O projeto serve para estudo, evolução técnica e uso pessoal. Não é um serviço de consultoria financeira e ainda não passou por auditoria independente de segurança.

## Autor

Desenvolvido por **Sávio Neri Pessoa**.

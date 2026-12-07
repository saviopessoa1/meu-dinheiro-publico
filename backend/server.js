import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { conexoesBanco } from './db.js';
import { exigirAutenticacao, exigirOrigemConfiavel } from './exigirAutenticacao.js';
import { verificarConfiguracaoDaSessao } from './sessao.js';
import { rotasAutenticacao } from './rotas/autenticacao.js';
import { rotasLancamentos } from './rotas/lancamentos.js';
import { rotasResumo } from './rotas/resumo.js';
import { rotasReserva } from './rotas/reserva.js';
import { rotasMetas } from './rotas/metas.js';
import { rotasDividas } from './rotas/dividas.js';
import { rotasFinanceiro } from './rotas/financeiro.js';

// Se faltar o SEGREDO_SESSAO no .env, o servidor nem liga
verificarConfiguracaoDaSessao();

const aplicacao = express();
const PORTA = Number(process.env.PORTA) || 3000;
const ORIGEM_PERMITIDA = process.env.ORIGEM_FRONTEND || 'http://meusistema.local:8080';

aplicacao.disable('x-powered-by');

// Só o frontend em meusistema.local:8080 pode chamar esta API (e enviar o cookie de sessão)
aplicacao.use(
  cors({
    origin: ORIGEM_PERMITIDA, 
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    credentials: true,
  })
);
aplicacao.use(express.json({ limit: '50kb' }));
aplicacao.use(exigirOrigemConfiavel(ORIGEM_PERMITIDA));

// Teste rápido (público): a API está no ar e o PostgreSQL responde?
aplicacao.get('/api/saude', async (requisicao, resposta) => {
  try {
    await conexoesBanco.query('SELECT 1');
    resposta.json({ status: 'ok', banco: 'conectado' });
  } catch (erro) {
    console.error('Falha ao consultar o banco:', erro.message);
    resposta.status(500).json({ status: 'erro', banco: 'indisponivel' });
  }
});

// Login e cadastro são públicos; todo o resto exige estar logado
aplicacao.use('/api/auth', rotasAutenticacao);
aplicacao.use('/api/lancamentos', exigirAutenticacao, rotasLancamentos);
aplicacao.use('/api/resumo', exigirAutenticacao, rotasResumo);
aplicacao.use('/api/reserva', exigirAutenticacao, rotasReserva);
aplicacao.use('/api/metas', exigirAutenticacao, rotasMetas);
aplicacao.use('/api/dividas', exigirAutenticacao, rotasDividas);
aplicacao.use('/api/financeiro', exigirAutenticacao, rotasFinanceiro);

// Último recurso: JSON malformado ou erro inesperado
aplicacao.use((erro, requisicao, resposta, proximo) => {
  console.error('Erro não tratado:', erro.message);
  resposta.status(erro.status || 500).json({ erro: 'Requisição inválida.' });
});

aplicacao.listen(PORTA, () => {
  console.log(`API rodando em http://meusistema.local:${PORTA}`);
});
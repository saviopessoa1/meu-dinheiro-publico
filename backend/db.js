import 'dotenv/config';
import pg from 'pg';
import { converterResultado, prepararConsulta } from './consultasPostgres.js';

const { Pool, types } = pg;

// MySQL DATE_FORMAT() foi convertido para TO_CHAR(). Para outras consultas
// que retornem DATE, não transformar a data em Date local (evita fuso horário).
types.setTypeParser(types.builtins.DATE, (valor) => valor);
// COUNT(*) e IDs BIGSERIAL retornam int8: número enquanto for seguro.
types.setTypeParser(types.builtins.INT8, (valor) => {
  const numero = Number(valor);
  return Number.isSafeInteger(numero) ? numero : valor;
});

const pool = new Pool({
  host: process.env.BANCO_HOST || 'localhost',
  port: Number(process.env.BANCO_PORTA) || 5432,
  user: process.env.BANCO_USUARIO || 'postgres',
  password: process.env.BANCO_SENHA,
  database: process.env.BANCO_NOME || 'meu_dinheiro',
  max: Number(process.env.BANCO_CONEXOES) || 10,
  connectionTimeoutMillis: 8000,
  idleTimeoutMillis: 30000,
  ssl: process.env.BANCO_SSL === 'true' ? { rejectUnauthorized: true } : false,
  options: `-c timezone=${process.env.BANCO_FUSO || 'America/Bahia'}`,
});

pool.on('error', (erro) => {
  console.error('Erro em conexão ociosa do PostgreSQL:', erro.message);
});

/**
 * Mantém o formato mysql2 [linhas] / [resultado] da API existente, mas usa
 * exclusivamente PostgreSQL e seus parâmetros seguros. Isso evita alterar
 * contratos de retorno de todas as rotas durante a migração.
 */
async function executarConsulta(cliente, sql, parametros = []) {
  const consulta = prepararConsulta(sql, parametros);
  const resultado = await cliente.query(consulta, parametros);
  return converterResultado(resultado);
}

export const conexoesBanco = {
  query: (sql, parametros) => executarConsulta(pool, sql, parametros),
  end: () => pool.end(),
  async getConnection() {
    const cliente = await pool.connect();
    let transacaoAtiva = false;
    let liberado = false;
    return {
      query: (sql, parametros) => executarConsulta(cliente, sql, parametros),
      async beginTransaction() {
        if (transacaoAtiva) throw new Error('Já existe uma transação ativa.');
        await cliente.query('BEGIN');
        transacaoAtiva = true;
      },
      async commit() {
        if (!transacaoAtiva) return;
        await cliente.query('COMMIT');
        transacaoAtiva = false;
      },
      async rollback() {
        if (!transacaoAtiva) return;
        try { await cliente.query('ROLLBACK'); }
        finally { transacaoAtiva = false; }
      },
      release() {
        if (liberado) return;
        liberado = true;
        // O fluxo normal das rotas executa COMMIT/ROLLBACK antes de liberar.
        // O backend do pool do PostgreSQL restaura as conexões liberadas.
        cliente.release(transacaoAtiva);
      },
    };
  },
};

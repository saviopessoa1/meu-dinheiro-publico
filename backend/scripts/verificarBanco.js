/**
 * Verificação PostgreSQL real. Não altera permanentemente nenhum registro:
 * testes de INSERT/UPDATE/DELETE/CALL são feitos dentro de uma transação
 * que sempre termina com ROLLBACK.
 * Execute: npm run verificar-banco
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { conexoesBanco } from '../db.js';

const tabelasEsperadas = [
  'grupos_financeiros', 'perfis_reserva', 'usuarios', 'reserva_emergencia',
  'categorias', 'metas', 'dividas', 'lancamentos', 'pagamentos_lancamento',
  'tags', 'lancamentos_tags', 'lancamentos_detalhes', 'operacoes_divida',
  'contas_bancarias', 'cartoes_credito', 'faturas_cartao',
  'operacoes_pix_credito', 'itens_fatura_cartao', 'pagamentos_fatura',
  'movimentacoes_conta',
];

function garantir(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}

async function executar() {
  const conexao = await conexoesBanco.getConnection();
  try {
    const [[ambiente]] = await conexao.query(
      "SELECT current_database() AS banco, current_setting('TimeZone') AS fuso, version() AS versao"
    );
    console.log(`Conectado: ${ambiente.banco} | Fuso: ${ambiente.fuso}`);
    garantir(ambiente.banco === 'meu_dinheiro', 'Conexão não aponta para o banco meu_dinheiro.');

    const [tabelas] = await conexao.query(
      "SELECT table_name AS nome FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'"
    );
    const encontradas = new Set(tabelas.map((item) => item.nome));
    const faltantes = tabelasEsperadas.filter((item) => !encontradas.has(item));
    garantir(faltantes.length === 0, `Tabelas ausentes: ${faltantes.join(', ')}`);
    console.log(`OK: ${tabelasEsperadas.length} tabelas esperadas encontradas.`);

    const [[view]] = await conexao.query("SELECT to_regclass('public.vw_saldo_atual_dividas') AS nome");
    garantir(view.nome != null, 'View de dívidas ausente.');

    const [funcoes] = await conexao.query(
      "SELECT proname FROM pg_proc WHERE proname IN ('sp_registrar_pagamento_divida','update_lancamento_status')"
    );
    garantir(funcoes.length === 2, 'Procedure ou trigger de pagamentos ausente.');

    const [grupos] = await conexao.query("SELECT id FROM grupos_financeiros WHERE nome = 'Necessidade'");
    garantir(grupos.length === 1, 'O grupo Necessidade não existe (script inicial incompleto).');

    const [grupoFuturo] = await conexao.query("SELECT id FROM grupos_financeiros WHERE nome = 'Futuro'");
    garantir(grupoFuturo.length === 1, 'O grupo Futuro não existe.');

    await conexao.beginTransaction();
    const emailTeste = `migracao-${randomUUID()}@teste.invalid`;
    const [usuario] = await conexao.query(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)',
      ['Teste temporário', emailTeste, 'HASH_TESTE']
    );
    const usuarioId = usuario.insertId;
    const [categoria] = await conexao.query(
      "INSERT INTO categorias (usuario_id, grupo_id, nome, tipo) VALUES (?, ?, 'Teste validação', 'Saida')",
      [usuarioId, grupos[0].id]
    );
    const [lancamento] = await conexao.query(
      "INSERT INTO lancamentos (usuario_id, categoria_id, data_movimentacao, descricao, valor, tipo, finalidade) VALUES (?, ?, '2026-11-17', 'Teste trigger', 100, 'Saida', 'Despesa_Comum')",
      [usuarioId, categoria.insertId]
    );
    const [pagamento] = await conexao.query(
      "INSERT INTO pagamentos_lancamento (lancamento_id, usuario_id, chave_requisicao, data_pagamento, valor, meio_pagamento) VALUES (?, ?, ?, '2026-11-17', 40, 'Pix')",
      [lancamento.insertId, usuarioId, randomUUID()]
    );
    let [[resultado]] = await conexao.query('SELECT valor_pago, status_baixa FROM lancamentos WHERE id = ?', [lancamento.insertId]);
    garantir(Number(resultado.valor_pago) === 40 && resultado.status_baixa === 'Parcial', 'Trigger INSERT de pagamento falhou.');
    await conexao.query('UPDATE pagamentos_lancamento SET valor = 100 WHERE id = ?', [pagamento.insertId]);
    [[resultado]] = await conexao.query('SELECT valor_pago, status_baixa FROM lancamentos WHERE id = ?', [lancamento.insertId]);
    garantir(Number(resultado.valor_pago) === 100 && resultado.status_baixa === 'Pago', 'Trigger UPDATE de pagamento falhou.');
    await conexao.query('DELETE FROM pagamentos_lancamento WHERE id = ?', [pagamento.insertId]);
    [[resultado]] = await conexao.query('SELECT valor_pago, status_baixa FROM lancamentos WHERE id = ?', [lancamento.insertId]);
    garantir(Number(resultado.valor_pago) === 0 && resultado.status_baixa === 'Pendente', 'Trigger DELETE de pagamento falhou.');

    const [categoriaDivida] = await conexao.query(
      "INSERT INTO categorias (usuario_id, grupo_id, nome, tipo) VALUES (?, ?, 'Dívidas teste', 'Saida')",
      [usuarioId, grupoFuturo[0].id]
    );
    const [divida] = await conexao.query(
      "INSERT INTO dividas (usuario_id, credor, saldo_inicial, taxa_juros_mensal, parcela_minima, dia_vencimento) VALUES (?, 'Credor teste', 100, 0, 0, 10)",
      [usuarioId]
    );
    await conexao.query('CALL sp_registrar_pagamento_divida(?, ?, ?, ?, ?, ?, ?, ?)', [
      usuarioId, divida.insertId, categoriaDivida.insertId, '2026-11-17', 100, 0, 'Teste procedure', randomUUID(),
    ]);
    const [[saldo]] = await conexao.query('SELECT saldo_atual FROM vw_saldo_atual_dividas WHERE divida_id = ?', [divida.insertId]);
    garantir(Number(saldo.saldo_atual) === 0, 'A procedure não amortizou integralmente a dívida.');
    console.log('OK: INSERT/UPDATE/DELETE de pagamentos, triggers, procedure e view de dívidas.');
    console.log('Nenhuma alteração permanente será gravada; revertendo transação.');
  } finally {
    await conexao.rollback();
    conexao.release();
    await conexoesBanco.end();
  }
}

executar().catch((erro) => {
  console.error('Falha na verificação PostgreSQL:', erro.message);
  process.exitCode = 1;
});

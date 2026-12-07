import test from 'node:test';
import assert from 'node:assert/strict';
import { parametrizarConsulta, prepararConsulta, converterResultado } from '../consultasPostgres.js';
import { adicionarMeses, gerarOcorrencias } from '../recorrencias.js';

// Testes sem conexão ao banco: executáveis antes do npm install.
test('parâmetros SQL numerados, incluindo subconsultas e filtro dinâmico', () => {
  assert.equal(
    parametrizarConsulta('SELECT * FROM lancamentos WHERE usuario_id=? AND id IN (?, ?) LIMIT 1', [1, 2, 3]),
    'SELECT * FROM lancamentos WHERE usuario_id=$1 AND id IN ($2, $3) LIMIT 1'
  );
});

test('strings e comentários SQL não viram parâmetros', () => {
  const entrada = `SELECT '?' AS literal, "campo?" FROM usuarios /* ? */ WHERE id = ? -- ?\nAND email = ?`;
  const esperado = `SELECT '?' AS literal, "campo?" FROM usuarios /* ? */ WHERE id = $1 -- ?\nAND email = $2`;
  assert.equal(parametrizarConsulta(entrada, [5, 'email@teste.com']), esperado);
});

test('aspas SQL escapadas também preservam literal', () => {
  assert.equal(parametrizarConsulta("SELECT 'ab''?''c' AS nome WHERE id = ?", [9]),
    "SELECT 'ab''?''c' AS nome WHERE id = $1");
});

test('quantidade de parâmetros incorreta é detectada', () => {
  assert.throws(() => parametrizarConsulta('SELECT ? + ?', [1]), /esperados 2/);
  assert.throws(() => parametrizarConsulta('SELECT 1', [1]), /esperados 0/);
});

test('RETURNING id para tabela de ID automático', () => {
  assert.equal(prepararConsulta('INSERT INTO usuarios (nome) VALUES (?)', ['Alice']),
    'INSERT INTO usuarios (nome) VALUES ($1) RETURNING id');
  assert.equal(prepararConsulta('INSERT INTO lancamentos_tags (lancamento_id, tag_id, usuario_id) VALUES (?, ?, ?)', [1, 2, 3]),
    'INSERT INTO lancamentos_tags (lancamento_id, tag_id, usuario_id) VALUES ($1, $2, $3)');
});

test('UPSERT do PostgreSQL mantém RETURNING id', () => {
  assert.match(prepararConsulta('INSERT INTO reserva_emergencia (usuario_id) VALUES (?) ON CONFLICT (usuario_id) DO UPDATE SET usuario_id = EXCLUDED.usuario_id', [10]), /RETURNING id$/);
});

test('converter resultado SELECT e UPDATE para contrato das rotas', () => {
  assert.deepEqual(converterResultado({ command: 'SELECT', rows: [{ id: 1 }], fields: [] })[0], [{ id: 1 }]);
  assert.deepEqual(converterResultado({ command: 'INSERT', rows: [{ id: 50 }], rowCount: 1 })[0].insertId, 50);
  assert.deepEqual(converterResultado({ command: 'UPDATE', rows: [], rowCount: 1 })[0].affectedRows, 1);
});

test('parcelamento mantém centavos e ajuste de fim de mês', () => {
  assert.equal(adicionarMeses('2026-01-31', 1), '2026-02-28');
  const parcelas = gerarOcorrencias({ data: '2026-01-31', valor: 100, formaPagamento: 'Parcelado', quantidade: 3 });
  assert.deepEqual(parcelas.map((parcela) => parcela.valor), [33.34, 33.33, 33.33]);
  assert.equal(parcelas[1].data, '2026-02-28');
});

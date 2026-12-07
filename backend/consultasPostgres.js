/**
 * Adapta parâmetros posicionais da API antiga (?) para os parâmetros
 * seguros do PostgreSQL ($1, $2...). Não substitui valores por texto.
 * Ignora pontos de interrogação dentro de strings/comentários SQL.
 */
export function parametrizarConsulta(sql, parametros = []) {
  if (typeof sql !== 'string') throw new TypeError('A consulta SQL deve ser uma string.');
  if (!Array.isArray(parametros)) throw new TypeError('Os parâmetros SQL devem ser uma lista.');
  let resultado = '';
  let posicao = 0;
  let estado = 'sql';
  for (let i = 0; i < sql.length; i += 1) {
    const caractere = sql[i];
    const seguinte = sql[i + 1];
    if (estado === 'sql') {
      if (caractere === "'") { estado = 'texto'; resultado += caractere; continue; }
      if (caractere === '"') { estado = 'identificador'; resultado += caractere; continue; }
      if (caractere === '-' && seguinte === '-') { estado = 'linha'; resultado += '--'; i++; continue; }
      if (caractere === '/' && seguinte === '*') { estado = 'bloco'; resultado += '/*'; i++; continue; }
      if (caractere === '?') { resultado += `$${++posicao}`; continue; }
    } else if (estado === 'texto') {
      if (caractere === "'" && seguinte === "'") { resultado += "''"; i++; continue; }
      if (caractere === "'") estado = 'sql';
    } else if (estado === 'identificador') {
      if (caractere === '"' && seguinte === '"') { resultado += '""'; i++; continue; }
      if (caractere === '"') estado = 'sql';
    } else if (estado === 'linha') {
      if (caractere === '\n') estado = 'sql';
    } else if (estado === 'bloco') {
      if (caractere === '*' && seguinte === '/') { resultado += '*/'; i++; estado = 'sql'; continue; }
    }
    resultado += caractere;
  }
  if (posicao !== parametros.length) {
    throw new Error(`Parâmetros incorretos na consulta PostgreSQL: esperados ${posicao}, recebidos ${parametros.length}.`);
  }
  return resultado;
}

// Todas as tabelas abaixo têm uma coluna id gerada pelo banco.
// PostgreSQL não fornece insertId como mysql2; usa RETURNING id.
const tabelasComId = new Set([
  'grupos_financeiros', 'perfis_reserva', 'usuarios', 'reserva_emergencia', 'categorias',
  'metas', 'dividas', 'lancamentos', 'pagamentos_lancamento', 'tags',
  'lancamentos_detalhes', 'operacoes_divida', 'contas_bancarias', 'cartoes_credito',
  'faturas_cartao', 'operacoes_pix_credito', 'itens_fatura_cartao',
  'pagamentos_fatura', 'movimentacoes_conta',
]);

export function prepararConsulta(sql, parametros = []) {
  let consulta = parametrizarConsulta(sql, parametros).trim();
  const insert = /^INSERT\s+INTO\s+(?:public\.)?(\w+)\b/i.exec(consulta);
  if (insert && tabelasComId.has(insert[1].toLowerCase()) && !/\bRETURNING\b/i.test(consulta)) {
    consulta = consulta.replace(/;\s*$/, '');
    consulta += ' RETURNING id';
  }
  return consulta;
}

export function converterResultado(resultado) {
  // Contrato de resposta preservado para não alterar as APIs do frontend.
  if (resultado.command === 'SELECT') return [resultado.rows, resultado.fields];
  return [{
    insertId: resultado.rows?.[0]?.id ?? null,
    affectedRows: resultado.rowCount ?? 0,
  }, resultado.fields];
}

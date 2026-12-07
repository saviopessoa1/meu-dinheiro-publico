import { conexoesBanco } from './db.js';

const NOME_DA_CATEGORIA = 'Reserva e metas';

// Cria um lançamento de aporte (na reserva, se metaId for null; ou em uma meta).
// Devolve { codigo, corpo } para a rota responder.
export async function registrarAporte({ usuarioId, metaId, dados, descricaoPadrao }) {
  try {
    const [categorias] = await conexoesBanco.query(
      `SELECT id
         FROM categorias
        WHERE nome = ? AND tipo = 'Saida' AND (usuario_id IS NULL OR usuario_id = ?)
        ORDER BY usuario_id IS NULL
        LIMIT 1`,
      [NOME_DA_CATEGORIA, usuarioId]
    );
    if (categorias.length === 0) {
      return {
        codigo: 500,
        corpo: { erro: 'A categoria "Reserva e metas" não foi encontrada. Rode o dados_iniciais.sql.' },
      };
    }

    const [resultado] = await conexoesBanco.query(
      `INSERT INTO lancamentos
         (usuario_id, categoria_id, meta_id, chave_requisicao, data_movimentacao,
          descricao, valor, tipo, finalidade)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Saida', ?)`,
      [
        usuarioId,
        categorias[0].id,
        metaId,
        dados.chaveRequisicao,
        dados.data,
        dados.descricao || descricaoPadrao,
        dados.valor,
        metaId ? 'Aporte_Meta' : 'Aporte_Reserva',
      ]
    );
    return { codigo: 201, corpo: { id: resultado.insertId } };
  } catch (erro) {
    // Mesma chave enviada duas vezes: devolve o aporte que já foi salvo
    if (erro.code === '23505' && dados.chaveRequisicao) {
      const [existentes] = await conexoesBanco.query(
        'SELECT id FROM lancamentos WHERE usuario_id = ? AND chave_requisicao = ?',
        [usuarioId, dados.chaveRequisicao]
      );
      if (existentes.length > 0) return { codigo: 200, corpo: { id: existentes[0].id } };
    }
    if (erro.code === 'P0001') return { codigo: 400, corpo: { erro: erro.message } };
    console.error('Erro ao registrar aporte:', erro.message);
    return { codigo: 500, corpo: { erro: 'Não foi possível registrar o aporte.' } };
  }
}
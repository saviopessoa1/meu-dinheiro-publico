import { Router } from 'express';
import { conexoesBanco } from '../db.js';
import { registrarAporte } from '../aportes.js';
import { validarAporte, validarMeta } from '../validacoes.js';

export const rotasMetas = Router();

// Metas ativas com quanto já foi guardado em cada uma (soma dos aportes na meta)
async function buscarMetas(usuarioId, metaId = null) {
  const filtroMeta = metaId ? ' AND m.id = ?' : '';
  const parametros = metaId ? [usuarioId, metaId] : [usuarioId];

  const [linhas] = await conexoesBanco.query(
    `SELECT m.id,
            m.nome,
            m.valor_alvo AS "valorAlvo",
            TO_CHAR(m.data_alvo, 'YYYY-MM-DD') AS "dataAlvo",
            COALESCE(SUM(l.valor), 0) AS guardado
       FROM metas m
       LEFT JOIN lancamentos l
              ON l.meta_id = m.id
             AND l.usuario_id = m.usuario_id
             AND l.finalidade = 'Aporte_Meta'
      WHERE m.usuario_id = ? AND m.status = 'Ativa'${filtroMeta}
      GROUP BY m.id, m.nome, m.valor_alvo, m.data_alvo
      ORDER BY m.id`,
    parametros
  );
  return linhas.map((linha) => ({
    ...linha,
    valorAlvo: Number(linha.valorAlvo),
    guardado: Number(linha.guardado),
  }));
}

const lerId = (requisicao) => {
  const id = Number(requisicao.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// GET /api/metas
rotasMetas.get('/', async (requisicao, resposta) => {
  try {
    resposta.json(await buscarMetas(requisicao.usuarioId));
  } catch (erro) {
    console.error('Erro ao listar metas:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar as metas.' });
  }
});

// POST /api/metas  { nome, valorAlvo, prazoMeses }
rotasMetas.post('/', async (requisicao, resposta) => {
  const { erro, dados } = validarMeta(requisicao.body);
  if (erro) return resposta.status(400).json({ erro });

  try {
    const [resultado] = await conexoesBanco.query(
      `INSERT INTO metas (usuario_id, nome, valor_alvo, data_alvo)
       VALUES (?, ?, ?, (CURRENT_DATE + (?::int * INTERVAL '1 month'))::date)`,
      [requisicao.usuarioId, dados.nome, dados.valorAlvo, dados.prazoMeses]
    );
    const [meta] = await buscarMetas(requisicao.usuarioId, resultado.insertId);
    resposta.status(201).json(meta);
  } catch (erroBanco) {
    console.error('Erro ao criar meta:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível salvar a meta.' });
  }
});

// PUT /api/metas/:id  { nome, valorAlvo, prazoMeses }  (o prazo conta a partir de hoje)
rotasMetas.put('/:id', async (requisicao, resposta) => {
  const id = lerId(requisicao);
  if (!id) return resposta.status(400).json({ erro: 'Meta inválida.' });

  const { erro, dados } = validarMeta(requisicao.body);
  if (erro) return resposta.status(400).json({ erro });

  try {
    const { usuarioId } = requisicao;
    if ((await buscarMetas(usuarioId, id)).length === 0) {
      return resposta.status(404).json({ erro: 'Meta não encontrada.' });
    }

    await conexoesBanco.query(
      `UPDATE metas
          SET nome = ?, valor_alvo = ?, data_alvo = (CURRENT_DATE + (?::int * INTERVAL '1 month'))::date
        WHERE id = ? AND usuario_id = ? AND status = 'Ativa'`,
      [dados.nome, dados.valorAlvo, dados.prazoMeses, id, usuarioId]
    );
    const [meta] = await buscarMetas(usuarioId, id);
    resposta.json(meta);
  } catch (erroBanco) {
    console.error('Erro ao editar meta:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível salvar a meta.' });
  }
});

// DELETE /api/metas/:id -> não apaga: marca como Cancelada (os aportes continuam no histórico)
rotasMetas.delete('/:id', async (requisicao, resposta) => {
  const id = lerId(requisicao);
  if (!id) return resposta.status(400).json({ erro: 'Meta inválida.' });

  try {
    const { usuarioId } = requisicao;
    if ((await buscarMetas(usuarioId, id)).length === 0) {
      return resposta.status(404).json({ erro: 'Meta não encontrada.' });
    }
    await conexoesBanco.query(
      `UPDATE metas SET status = 'Cancelada' WHERE id = ? AND usuario_id = ? AND status = 'Ativa'`,
      [id, usuarioId]
    );
    resposta.json({ ok: true });
  } catch (erroBanco) {
    console.error('Erro ao remover meta:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível remover a meta.' });
  }
});

// POST /api/metas/:id/aportes -> registra um aporte na meta (vira um lançamento)
rotasMetas.post('/:id/aportes', async (requisicao, resposta) => {
  const id = lerId(requisicao);
  if (!id) return resposta.status(400).json({ erro: 'Meta inválida.' });

  const { erro, dados } = validarAporte(requisicao.body);
  if (erro) return resposta.status(400).json({ erro });

  try {
    const { usuarioId } = requisicao;
    const [meta] = await buscarMetas(usuarioId, id);
    if (!meta) return resposta.status(404).json({ erro: 'Meta não encontrada.' });

    const { codigo, corpo } = await registrarAporte({
      usuarioId,
      metaId: id,
      dados,
      descricaoPadrao: `Aporte na meta ${meta.nome}`.slice(0, 150),
    });
    resposta.status(codigo).json(corpo);
  } catch (erroBanco) {
    console.error('Erro ao registrar aporte na meta:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível registrar o aporte.' });
  }
});
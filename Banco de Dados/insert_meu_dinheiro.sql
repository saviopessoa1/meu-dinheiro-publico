
-- ============================================================
-- MEU DINHEIRO - CATEGORIAS INICIAIS (POSTGRESQL)
-- Execute no banco meu_dinheiro.
-- Pode executar novamente sem duplicar categorias.
-- ============================================================

INSERT INTO categorias (
    usuario_id,
    grupo_id,
    nome,
    tipo
)
VALUES
-- ENTRADA
(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Entrada'), 'Renda', 'Entrada'),

-- NECESSIDADE
(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Necessidade'), 'Moradia', 'Saida'),

(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Necessidade'), 'Contas e serviços', 'Saida'),

(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Necessidade'), 'Mercado', 'Saida'),

(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Necessidade'), 'Transporte', 'Saida'),

(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Necessidade'), 'Saúde', 'Saida'),

-- DESEJO
(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Desejo'), 'Assinaturas', 'Saida'),

(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Desejo'), 'Lazer', 'Saida'),

(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Desejo'), 'Compras', 'Saida'),

-- FUTURO
(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Futuro'), 'Dívidas e parcelas', 'Saida'),

(NULL, (SELECT id FROM grupos_financeiros
        WHERE nome = 'Futuro'), 'Reserva e metas', 'Saida')

ON CONFLICT ON CONSTRAINT uk_categoria_usuario_nome
DO NOTHING;

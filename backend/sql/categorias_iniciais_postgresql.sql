-- Carga inicial de categorias para o Meu Dinheiro, equivalente às opções
-- estáticas do frontend. Pode executar mais de uma vez; não duplica categorias.
-- Execute somente no PostgreSQL meu_dinheiro já criado com seu schema.

INSERT INTO categorias (usuario_id, grupo_id, nome, tipo)
SELECT NULL, g.id, dados.nome, dados.tipo::tp_tipo_categoria
FROM (VALUES
  ('Mercado', 'Saida', 'Necessidade'),
  ('Renda', 'Entrada', 'Entrada'),
  ('Moradia', 'Saida', 'Necessidade'),
  ('Contas e serviços', 'Saida', 'Necessidade'),
  ('Transporte', 'Saida', 'Necessidade'),
  ('Saúde', 'Saida', 'Necessidade'),
  ('Assinaturas', 'Saida', 'Desejo'),
  ('Lazer', 'Saida', 'Desejo'),
  ('Compras', 'Saida', 'Desejo'),
  ('Dívidas e parcelas', 'Saida', 'Futuro'),
  ('Reserva e metas', 'Saida', 'Futuro'),
  ('Encargos financeiros', 'Saida', 'Futuro')
) AS dados(nome, tipo, grupo)
JOIN grupos_financeiros g ON g.nome = dados.grupo
ON CONFLICT (usuario_id_chave, nome) DO NOTHING;

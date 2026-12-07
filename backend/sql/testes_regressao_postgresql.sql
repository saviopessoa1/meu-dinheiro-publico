-- ============================================================================
-- TESTES DE REGRESSAO - MEU DINHEIRO / PostgreSQL
-- Execute SOMENTE depois de meu_dinheiro_postgresql_equivalente.sql.
-- Todas as insercoes abaixo sao desfeitas pelo ROLLBACK final.
-- ============================================================================
BEGIN;

DO $testes$
DECLARE
    v_usuario INT;
    v_usuario_2 INT;
    v_categoria_saida INT;
    v_categoria_outro INT;
    v_grupo INT;
    v_lancamento INT;
    v_pagamento_1 BIGINT;
    v_pagamento_2 BIGINT;
    v_divida INT;
    v_saldo NUMERIC(15,2);
    v_valor_pago NUMERIC(15,2);
    v_status tp_status_baixa;
    v_conta INT;
    v_cartao INT;
    v_fatura BIGINT;
    v_pix BIGINT;
    v_email VARCHAR(150);
    v_erro_esperado BOOLEAN;
BEGIN
    v_email := 'teste.pg.' || md5(random()::text) || '@example.test';

    INSERT INTO usuarios (nome, email, senha_hash)
    VALUES ('Usuario de teste', v_email, 'hash-ficticio-nao-usar-em-producao')
    RETURNING id INTO v_usuario;

    INSERT INTO usuarios (nome, email, senha_hash)
    VALUES ('Outro usuario de teste', 'outro.' || md5(random()::text) || '@example.test', 'hash-ficticio')
    RETURNING id INTO v_usuario_2;

    -- Comparacao case-insensitive do e-mail (utf8mb4_unicode_ci no MySQL).
    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE email = upper(v_email)) THEN
        RAISE EXCEPTION 'FALHA: e-mail deveria comparar sem diferenciar caixa.';
    END IF;

    SELECT id INTO STRICT v_grupo FROM grupos_financeiros WHERE nome = 'Futuro';

    INSERT INTO categorias (usuario_id, grupo_id, nome, tipo)
    VALUES (v_usuario, v_grupo, 'Teste Saida', 'Saida')
    RETURNING id INTO v_categoria_saida;

    INSERT INTO categorias (usuario_id, grupo_id, nome, tipo)
    VALUES (v_usuario_2, v_grupo, 'Outra categoria', 'Saida')
    RETURNING id INTO v_categoria_outro;

    -- A categoria de outro usuario deve ser bloqueada.
    v_erro_esperado := FALSE;
    BEGIN
        INSERT INTO lancamentos
            (usuario_id, categoria_id, data_movimentacao, descricao, valor, tipo, finalidade)
        VALUES
            (v_usuario, v_categoria_outro, CURRENT_DATE, 'Nao permitido', 10, 'Saida', 'Despesa_Comum');
    EXCEPTION WHEN raise_exception THEN
        v_erro_esperado := TRUE;
    END;
    IF NOT v_erro_esperado THEN
        RAISE EXCEPTION 'FALHA: categoria de outro usuario foi aceita.';
    END IF;

    INSERT INTO lancamentos
        (usuario_id, categoria_id, data_movimentacao, descricao, valor, tipo, finalidade,
         meio_pagamento)
    VALUES
        (v_usuario, v_categoria_saida, CURRENT_DATE, 'Compra de teste', 100, 'Saida',
         'Despesa_Comum', 'Pix')
    RETURNING id INTO v_lancamento;

    -- Snapshot historico deve ser preenchido.
    IF NOT EXISTS (
        SELECT 1 FROM lancamentos
         WHERE id = v_lancamento
           AND categoria_nome_historico = 'Teste Saida'
           AND grupo_nome_historico = 'Futuro'
    ) THEN
        RAISE EXCEPTION 'FALHA: snapshot historico nao foi criado.';
    END IF;

    INSERT INTO pagamentos_lancamento
        (lancamento_id, usuario_id, chave_requisicao, data_pagamento, valor, meio_pagamento)
    VALUES (v_lancamento, v_usuario, 'teste-pag-1', CURRENT_DATE, 30, 'Pix')
    RETURNING id INTO v_pagamento_1;

    SELECT valor_pago, status_baixa INTO v_valor_pago, v_status
      FROM lancamentos WHERE id = v_lancamento;
    IF v_valor_pago <> 30 OR v_status <> 'Parcial' THEN
        RAISE EXCEPTION 'FALHA: pagamento parcial. Pago %, status %.', v_valor_pago, v_status;
    END IF;

    UPDATE pagamentos_lancamento SET valor = 50 WHERE id = v_pagamento_1;

    INSERT INTO pagamentos_lancamento
        (lancamento_id, usuario_id, chave_requisicao, data_pagamento, valor)
    VALUES (v_lancamento, v_usuario, 'teste-pag-2', CURRENT_DATE, 50)
    RETURNING id INTO v_pagamento_2;

    SELECT valor_pago, status_baixa INTO v_valor_pago, v_status
      FROM lancamentos WHERE id = v_lancamento;
    IF v_valor_pago <> 100 OR v_status <> 'Pago' THEN
        RAISE EXCEPTION 'FALHA: pagamento total. Pago %, status %.', v_valor_pago, v_status;
    END IF;

    -- O limite de valor_pago precisa bloquear pagamentos superiores a 100.
    v_erro_esperado := FALSE;
    BEGIN
        INSERT INTO pagamentos_lancamento
            (lancamento_id, usuario_id, chave_requisicao, data_pagamento, valor)
        VALUES (v_lancamento, v_usuario, 'teste-pag-excesso', CURRENT_DATE, 1);
    EXCEPTION WHEN check_violation THEN
        v_erro_esperado := TRUE;
    END;
    IF NOT v_erro_esperado THEN
        RAISE EXCEPTION 'FALHA: pagamento excedente nao foi bloqueado.';
    END IF;

    DELETE FROM pagamentos_lancamento WHERE id = v_pagamento_2;
    SELECT valor_pago, status_baixa INTO v_valor_pago, v_status
      FROM lancamentos WHERE id = v_lancamento;
    IF v_valor_pago <> 50 OR v_status <> 'Parcial' THEN
        RAISE EXCEPTION 'FALHA: exclusao de pagamento nao atualizou o status.';
    END IF;

    -- Divida: procedimento deve criar lancamento e operacoes sem COMMIT interno.
    INSERT INTO dividas
        (usuario_id, credor, saldo_inicial, taxa_juros_mensal, parcela_minima,
         dia_vencimento)
    VALUES (v_usuario, 'Credor teste', 100, 0.0100, 10, 10)
    RETURNING id INTO v_divida;

    CALL sp_registrar_pagamento_divida(
        v_usuario, v_divida, v_categoria_saida, CURRENT_DATE,
        100.00, 10.00, 'Pagamento teste', 'teste-divida-1'
    );

    SELECT saldo_atual INTO STRICT v_saldo
      FROM vw_saldo_atual_dividas
     WHERE divida_id = v_divida AND usuario_id = v_usuario;
    IF v_saldo <> 0 THEN
        RAISE EXCEPTION 'FALHA: saldo da divida esperado 0, obtido %.', v_saldo;
    END IF;

    -- Conta, cartao, fatura e Pix no credito: integridade das FKs compostas.
    INSERT INTO contas_bancarias (usuario_id, nome, saldo_inicial)
    VALUES (v_usuario, 'Conta teste', 0)
    RETURNING id INTO v_conta;

    INSERT INTO cartoes_credito
        (usuario_id, nome, limite_total, dia_fechamento, dia_vencimento)
    VALUES (v_usuario, 'Cartao teste', 1000, 5, 12)
    RETURNING id INTO v_cartao;

    INSERT INTO faturas_cartao
        (cartao_id, usuario_id, data_vencimento, data_fechamento)
    VALUES (v_cartao, v_usuario, CURRENT_DATE + 30, CURRENT_DATE + 23)
    RETURNING id INTO v_fatura;

    INSERT INTO operacoes_pix_credito
        (usuario_id, conta_id, cartao_id, fatura_id, chave_requisicao,
         data_operacao, descricao, valor_transferido, valor_cobrado, encargos)
    VALUES (v_usuario, v_conta, v_cartao, v_fatura, 'teste-pix-credito-1',
            CURRENT_DATE, 'Transferencia de limite', 100, 110, 10)
    RETURNING id INTO v_pix;

    INSERT INTO itens_fatura_cartao
        (usuario_id, fatura_id, operacao_pix_id, tipo_item,
         descricao, valor, principal, encargos)
    VALUES (v_usuario, v_fatura, v_pix, 'Pix_Credito',
            'Pix no credito teste', 110, 100, 10);

    INSERT INTO movimentacoes_conta
        (usuario_id, conta_id, operacao_pix_id, tipo, descricao, valor, data_movimentacao)
    VALUES (v_usuario, v_conta, v_pix, 'Entrada_Credito',
            'Credito nao e receita', 100, CURRENT_DATE);

    IF NOT EXISTS (SELECT 1 FROM movimentacoes_conta
                    WHERE operacao_pix_id = v_pix AND tipo = 'Entrada_Credito') THEN
        RAISE EXCEPTION 'FALHA: movimentacao Pix no credito nao vinculada.';
    END IF;

    RAISE NOTICE 'OK: usuarios, categorias, isolamento, snapshots, pagamentos, dividas, contas, cartoes, faturas e Pix no credito.';
END;
$testes$ LANGUAGE plpgsql;

-- Nenhum dado de teste sera persistido.
ROLLBACK;

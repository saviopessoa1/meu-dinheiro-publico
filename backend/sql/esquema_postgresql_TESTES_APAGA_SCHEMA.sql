-- =================================================================================
-- PROJETO: BANCO DE DADOS FINANCEIRO PESSOAL (PostgreSQL)
-- SGBD: PostgreSQL (pgAdmin)
-- ATENCAO: script para ambiente de testes.
-- ATENCAO: apaga o schema public do banco meu_dinheiro; execute somente em testes.
-- Requer PostgreSQL 14+ com ICU habilitado. Nao migra registros do MySQL.
-- =================================================================================

-- Execute conectado ao banco PostgreSQL chamado meu_dinheiro.
-- O PostgreSQL nao aceita CREATE DATABASE dentro de uma transacao comum;
-- crie o banco vazio no pgAdmin antes de executar este arquivo.
-- TODAS as alteracoes de estrutura abaixo estao na mesma transacao.
BEGIN;

DO $verificar_banco$
BEGIN
    IF current_database() <> 'meu_dinheiro' THEN
        RAISE EXCEPTION 'Banco incorreto: %. Conecte-se ao banco meu_dinheiro antes de executar.', current_database();
    END IF;
END;
$verificar_banco$;

DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
GRANT USAGE ON SCHEMA public TO PUBLIC;
SET LOCAL search_path TO public;

-- MySQL utf8mb4_unicode_ci compara nomes sem diferenciar caixa/acentos.
-- ICU e necessario para aproximar essas comparacoes em campos UNIQUE.
-- Requer PostgreSQL compilado com suporte ICU (comum nas instalacoes oficiais).
CREATE COLLATION meu_dinheiro_ci (
    provider = icu,
    locale = 'und-u-ks-level1',
    deterministic = false
);

-- ==========================================
-- 0. CRIACAO DOS TIPOS ENUM
-- ==========================================
CREATE TYPE tp_tipo_categoria AS ENUM ('Entrada', 'Saida');
CREATE TYPE tp_status_meta AS ENUM ('Ativa', 'Concluida', 'Cancelada');
CREATE TYPE tp_status_divida AS ENUM ('Ativa', 'Paga', 'Renegociada');
CREATE TYPE tp_forma_pagamento AS ENUM ('Unico', 'Parcelado', 'Fixo');
-- Em lancamentos, Nao_Informado NAO e permitido (igual ao MySQL).
CREATE TYPE tp_meio_pagamento AS ENUM ('Pix', 'Dinheiro', 'Cartao_Debito', 'Cartao_Credito', 'Pix_Credito', 'Transferencia', 'Boleto');
-- Somente pagamentos_lancamento permite Nao_Informado.
CREATE TYPE tp_meio_pagamento_pagamento AS ENUM ('Pix', 'Dinheiro', 'Cartao_Debito', 'Cartao_Credito', 'Pix_Credito', 'Transferencia', 'Boleto', 'Nao_Informado');
CREATE TYPE tp_status_baixa AS ENUM ('Pendente', 'Parcial', 'Pago');
CREATE TYPE tp_tipo_lancamento AS ENUM ('Entrada', 'Saida');
CREATE TYPE tp_finalidade_lanc AS ENUM ('Despesa_Comum', 'Receita', 'Aporte_Reserva', 'Aporte_Meta', 'Pagamento_Divida');
CREATE TYPE tp_tipo_operacao_divida AS ENUM ('Acrescimo_Juros', 'Pagamento_Juros', 'Amortizacao_Principal', 'Estorno');
CREATE TYPE tp_status_fatura AS ENUM ('Aberta', 'Fechada', 'Paga');
CREATE TYPE tp_tipo_item_fatura AS ENUM ('Compra', 'Pix_Credito', 'Encargo', 'Assinatura');
CREATE TYPE tp_tipo_movimentacao AS ENUM ('Entrada_Credito', 'Saida_Fatura', 'Entrada_Lancamento', 'Saida_Lancamento', 'Ajuste_Entrada', 'Ajuste_Saida');


-- ==========================================
-- FUNCAO GLOBAL PARA ATUALIZAR TIMESTAMP
-- ==========================================
CREATE OR REPLACE FUNCTION update_atualizado_em()
RETURNS TRIGGER AS $$
BEGIN
    -- No MySQL ON UPDATE CURRENT_TIMESTAMP so altera quando ha mudanca real
    -- e quando o valor do timestamp nao foi explicitamente modificado.
    IF NEW IS DISTINCT FROM OLD
       AND NEW.atualizado_em IS NOT DISTINCT FROM OLD.atualizado_em THEN
        NEW.atualizado_em := CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- 1. TABELAS DE DOMINIO E ADMINISTRACAO
-- ==========================================

CREATE TABLE grupos_financeiros (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(50) COLLATE meu_dinheiro_ci NOT NULL UNIQUE,
    descricao VARCHAR(100)
);

INSERT INTO grupos_financeiros (nome, descricao) VALUES
('Necessidade', 'Gastos essenciais para sobrevivencia (50%)'),
('Desejo', 'Gastos com estilo de vida e lazer (30%)'),
('Futuro', 'Pagamento de dividas, metas e reserva (20%)'),
('Entrada', 'Receitas e rendimentos');


CREATE TABLE perfis_reserva (
    id SERIAL PRIMARY KEY,
    nome_perfil VARCHAR(50) COLLATE meu_dinheiro_ci NOT NULL UNIQUE,
    meses_minimos INT NOT NULL,
    meses_maximos INT NOT NULL,

    CONSTRAINT chk_perfis_meses_minimos CHECK (meses_minimos > 0),
    CONSTRAINT chk_perfis_meses_maximos CHECK (meses_maximos >= meses_minimos)
);

INSERT INTO perfis_reserva (nome_perfil, meses_minimos, meses_maximos) VALUES
('Estavel (CLT/Funcionario Publico)', 3, 6),
('Variavel (Autonomo/PJ)', 6, 12);

-- ==========================================
-- 2. USUARIOS E CONFIGURACOES
-- ==========================================

CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) COLLATE meu_dinheiro_ci NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_usuarios_atualizado_em
BEFORE UPDATE ON usuarios
FOR EACH ROW EXECUTE FUNCTION update_atualizado_em();


CREATE TABLE reserva_emergencia (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL UNIQUE,
    perfil_reserva_id INT NOT NULL,
    custo_essencial_mensal DECIMAL(15,2) NOT NULL CHECK (custo_essencial_mensal >= 0),
    meses_cobertura_desejada INT NOT NULL CHECK (meses_cobertura_desejada > 0),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT,
    FOREIGN KEY (perfil_reserva_id) REFERENCES perfis_reserva(id) ON DELETE RESTRICT
);

CREATE TRIGGER trg_reserva_atualizado_em
BEFORE UPDATE ON reserva_emergencia
FOR EACH ROW EXECUTE FUNCTION update_atualizado_em();

-- ==========================================
-- 3. CATEGORIAS GLOBAIS E PERSONALIZADAS
-- ==========================================

CREATE TABLE categorias (
    id SERIAL PRIMARY KEY,
    usuario_id INT NULL,
    grupo_id INT NOT NULL,
    nome VARCHAR(50) COLLATE meu_dinheiro_ci NOT NULL,
    tipo tp_tipo_categoria NOT NULL,

    usuario_id_chave INT GENERATED ALWAYS AS (COALESCE(usuario_id, 0)) STORED,

    CONSTRAINT uk_categoria_usuario_nome UNIQUE (usuario_id_chave, nome),
    CONSTRAINT fk_categoria_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT,
    CONSTRAINT fk_categoria_grupo FOREIGN KEY (grupo_id) REFERENCES grupos_financeiros(id) ON DELETE RESTRICT
);

-- ==========================================
-- 4. METAS E DIVIDAS
-- ==========================================

CREATE TABLE metas (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    nome VARCHAR(100) NOT NULL,
    valor_alvo DECIMAL(15,2) NOT NULL CHECK (valor_alvo > 0),
    data_alvo DATE NOT NULL,
    status tp_status_meta NOT NULL DEFAULT 'Ativa',
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uk_meta_usuario UNIQUE (id, usuario_id),
    CONSTRAINT fk_meta_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT
);

CREATE TABLE dividas (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    credor VARCHAR(100) NOT NULL,
    saldo_inicial DECIMAL(15,2) NOT NULL CHECK (saldo_inicial > 0),
    taxa_juros_mensal DECIMAL(5,4) NOT NULL CHECK (taxa_juros_mensal >= 0),
    parcela_minima DECIMAL(15,2) NOT NULL CHECK (parcela_minima >= 0),
    dia_vencimento INT NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
    status tp_status_divida NOT NULL DEFAULT 'Ativa',
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uk_divida_usuario UNIQUE (id, usuario_id),
    CONSTRAINT fk_divida_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT
);

-- ==========================================
-- 5. LANCAMENTOS FINANCEIROS
-- ==========================================

CREATE TABLE lancamentos (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    categoria_id INT NOT NULL,
    meta_id INT NULL,
    divida_id INT NULL,
    chave_requisicao VARCHAR(64) NULL,

    forma_pagamento tp_forma_pagamento NOT NULL DEFAULT 'Unico',
    meio_pagamento tp_meio_pagamento NULL,

    parcela_numero INT NULL,
    parcela_total INT NULL,
    serie_codigo CHAR(32) NULL,

    data_movimentacao DATE NOT NULL,
    descricao VARCHAR(150) NOT NULL,
    valor DECIMAL(15,2) NOT NULL CHECK (valor > 0),
    valor_pago DECIMAL(15,2) NOT NULL DEFAULT 0,
    status_baixa tp_status_baixa NOT NULL DEFAULT 'Pendente',
    tipo tp_tipo_lancamento NOT NULL,
    finalidade tp_finalidade_lanc NOT NULL,

    categoria_nome_historico VARCHAR(50) NULL,
    grupo_nome_historico VARCHAR(50) NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uk_lancamento_divida_usuario UNIQUE (id, divida_id, usuario_id),
    CONSTRAINT uk_lancamento_usuario UNIQUE (id, usuario_id),
    CONSTRAINT uk_lancamento_usuario_chave UNIQUE (usuario_id, chave_requisicao),
        
	CONSTRAINT chk_lancamento_valor_pago CHECK (valor_pago >= 0 AND valor_pago <= valor),

    CONSTRAINT chk_lancamento_forma_pagamento CHECK (
        (forma_pagamento = 'Unico' AND parcela_numero IS NULL AND parcela_total IS NULL AND serie_codigo IS NULL) OR
        (forma_pagamento = 'Fixo' AND parcela_numero IS NULL AND parcela_total IS NULL AND serie_codigo IS NOT NULL) OR
        (forma_pagamento = 'Parcelado' AND parcela_numero IS NOT NULL AND parcela_total IS NOT NULL AND parcela_total >= 2 AND parcela_numero BETWEEN 1 AND parcela_total AND serie_codigo IS NOT NULL)
    ),

    CONSTRAINT fk_lancamento_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT,
    CONSTRAINT fk_lancamento_categoria FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE RESTRICT,
    CONSTRAINT fk_lancamento_meta_usuario FOREIGN KEY (meta_id, usuario_id) REFERENCES metas(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_lancamento_divida_usuario FOREIGN KEY (divida_id, usuario_id) REFERENCES dividas(id, usuario_id) ON DELETE RESTRICT,

    CONSTRAINT chk_lancamento_finalidade CHECK (
        (finalidade = 'Despesa_Comum' AND tipo = 'Saida' AND meta_id IS NULL AND divida_id IS NULL) OR
        (finalidade = 'Receita' AND tipo = 'Entrada' AND meta_id IS NULL AND divida_id IS NULL) OR
        (finalidade = 'Aporte_Reserva' AND tipo = 'Saida' AND meta_id IS NULL AND divida_id IS NULL) OR
        (finalidade = 'Aporte_Meta' AND tipo = 'Saida' AND meta_id IS NOT NULL AND divida_id IS NULL) OR
        (finalidade = 'Pagamento_Divida' AND tipo = 'Saida' AND meta_id IS NULL AND divida_id IS NOT NULL)
    )
);

CREATE INDEX idx_lancamentos_usuario_data ON lancamentos(usuario_id, data_movimentacao);
CREATE INDEX idx_lancamentos_meta ON lancamentos(meta_id);
CREATE INDEX idx_lancamentos_divida ON lancamentos(divida_id);
CREATE INDEX idx_lancamentos_serie ON lancamentos(usuario_id, serie_codigo, parcela_numero);

-- ==========================================
-- 5.1 PAGAMENTOS EFETIVAMENTE REALIZADOS
-- ==========================================

CREATE TABLE pagamentos_lancamento (
    id BIGSERIAL PRIMARY KEY,
    lancamento_id INT NOT NULL,
    usuario_id INT NOT NULL,
    chave_requisicao VARCHAR(64) NOT NULL,
    data_pagamento DATE NOT NULL,
    valor DECIMAL(15,2) NOT NULL CHECK (valor > 0),
    meio_pagamento tp_meio_pagamento_pagamento NOT NULL DEFAULT 'Nao_Informado',
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uk_pagamento_usuario_chave UNIQUE (usuario_id, chave_requisicao),
    CONSTRAINT fk_pagamento_lancamento_usuario FOREIGN KEY (lancamento_id, usuario_id) REFERENCES lancamentos(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_pagamento_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT
);

CREATE INDEX idx_pagamentos_usuario_data ON pagamentos_lancamento(usuario_id, data_pagamento);
CREATE INDEX idx_pagamentos_lancamento ON pagamentos_lancamento(lancamento_id, usuario_id);

-- Uma funcao auxiliar recalcula o status de UM lancamento.
-- Bloqueia o lancamento ANTES de ler a soma dos pagamentos para impedir
-- atualizacao perdida quando duas transacoes pagam simultaneamente.
-- FOR NO KEY UPDATE e compativel com os KEY SHARE das FKs.
CREATE OR REPLACE FUNCTION fn_recalcular_pagamento_lancamento(
    p_lancamento_id INT,
    p_usuario_id INT
) RETURNS VOID AS $fn$
DECLARE
    v_valor_lancamento NUMERIC(15,2);
    v_soma NUMERIC(15,2);
BEGIN
    SELECT valor INTO v_valor_lancamento
      FROM lancamentos
     WHERE id = p_lancamento_id AND usuario_id = p_usuario_id
     FOR NO KEY UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Lancamento % do usuario % nao encontrado.',
            p_lancamento_id, p_usuario_id;
    END IF;

    SELECT COALESCE(SUM(valor), 0)::NUMERIC(15,2) INTO v_soma
      FROM pagamentos_lancamento
     WHERE lancamento_id = p_lancamento_id AND usuario_id = p_usuario_id;

    IF v_soma > v_valor_lancamento THEN
        RAISE EXCEPTION 'A soma dos pagamentos (%) supera o valor do lancamento (%).',
            v_soma, v_valor_lancamento
            USING ERRCODE = '23514';
    END IF;

    UPDATE lancamentos
       SET valor_pago = v_soma,
           status_baixa = CASE
               WHEN v_soma = 0 THEN 'Pendente'::tp_status_baixa
               WHEN v_soma = v_valor_lancamento THEN 'Pago'::tp_status_baixa
               ELSE 'Parcial'::tp_status_baixa
           END
     WHERE id = p_lancamento_id AND usuario_id = p_usuario_id;
END;
$fn$ LANGUAGE plpgsql;

-- Trigger unificada para INSERT/UPDATE/DELETE.
CREATE OR REPLACE FUNCTION update_lancamento_status()
RETURNS TRIGGER AS $fn$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM fn_recalcular_pagamento_lancamento(NEW.lancamento_id, NEW.usuario_id);
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        PERFORM fn_recalcular_pagamento_lancamento(OLD.lancamento_id, OLD.usuario_id);
        RETURN OLD;
    ELSE
        -- Quando muda o lancamento vinculado, recalcula ambos em ordem fixa
        -- para reduzir risco de deadlock em atualizacoes concorrentes.
        IF (NEW.lancamento_id, NEW.usuario_id)
           IS DISTINCT FROM (OLD.lancamento_id, OLD.usuario_id) THEN
            IF (OLD.usuario_id, OLD.lancamento_id) < (NEW.usuario_id, NEW.lancamento_id) THEN
                PERFORM fn_recalcular_pagamento_lancamento(OLD.lancamento_id, OLD.usuario_id);
                PERFORM fn_recalcular_pagamento_lancamento(NEW.lancamento_id, NEW.usuario_id);
            ELSE
                PERFORM fn_recalcular_pagamento_lancamento(NEW.lancamento_id, NEW.usuario_id);
                PERFORM fn_recalcular_pagamento_lancamento(OLD.lancamento_id, OLD.usuario_id);
            END IF;
        ELSE
            PERFORM fn_recalcular_pagamento_lancamento(NEW.lancamento_id, NEW.usuario_id);
        END IF;
        RETURN NEW;
    END IF;
END;
$fn$ LANGUAGE plpgsql;

CREATE TRIGGER trg_pagamento_lancamento_change
AFTER INSERT OR UPDATE OR DELETE ON pagamentos_lancamento
FOR EACH ROW EXECUTE FUNCTION update_lancamento_status();

-- ==========================================
-- 5.2 DETALHAMENTO, TAGS E CENTROS DE CUSTO
-- ==========================================

CREATE TABLE tags (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    nome VARCHAR(50) COLLATE meu_dinheiro_ci NOT NULL,
    cor CHAR(7) NOT NULL DEFAULT '#2563EB',
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_tag_usuario_nome UNIQUE (usuario_id, nome),
    CONSTRAINT uk_tag_id_usuario UNIQUE (id, usuario_id),
    CONSTRAINT chk_tag_cor CHECK (cor ~ '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT fk_tag_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT
);

CREATE TABLE lancamentos_tags (
    lancamento_id INT NOT NULL,
    tag_id INT NOT NULL,
    usuario_id INT NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (lancamento_id, tag_id),
    CONSTRAINT fk_lancamento_tag_lancamento FOREIGN KEY (lancamento_id, usuario_id) REFERENCES lancamentos(id, usuario_id) ON DELETE CASCADE,
    CONSTRAINT fk_lancamento_tag_tag FOREIGN KEY (tag_id, usuario_id) REFERENCES tags(id, usuario_id) ON DELETE CASCADE
);

CREATE INDEX idx_lancamentos_tags_tag ON lancamentos_tags(tag_id, usuario_id);

CREATE TABLE lancamentos_detalhes (
    id BIGSERIAL PRIMARY KEY,
    lancamento_id INT NOT NULL,
    usuario_id INT NOT NULL,
    categoria_id INT NOT NULL,
    subcategoria VARCHAR(50) NULL,
    descricao VARCHAR(150) NOT NULL,
    valor DECIMAL(15,2) NOT NULL CHECK (valor > 0),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_detalhe_lancamento FOREIGN KEY (lancamento_id, usuario_id) REFERENCES lancamentos(id, usuario_id) ON DELETE CASCADE,
    CONSTRAINT fk_detalhe_categoria FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE RESTRICT,
    CONSTRAINT fk_detalhe_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT
);

CREATE INDEX idx_detalhes_lancamento ON lancamentos_detalhes(lancamento_id, usuario_id);


-- ==========================================
-- 6. OPERACOES DA DIVIDA
-- ==========================================

CREATE TABLE operacoes_divida (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    divida_id INT NOT NULL,
    lancamento_id INT NULL,
    operacao_estornada_id INT NULL,

    tipo_operacao tp_tipo_operacao_divida NOT NULL,

    valor DECIMAL(15,2) NOT NULL CHECK (valor > 0),
    data_operacao DATE NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uk_operacao_estornada UNIQUE (operacao_estornada_id),
    CONSTRAINT uk_operacao_divida_usuario UNIQUE (id, divida_id, usuario_id),
    CONSTRAINT fk_operacao_divida_usuario FOREIGN KEY (divida_id, usuario_id) REFERENCES dividas(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_operacao_lancamento_divida_usuario FOREIGN KEY (lancamento_id, divida_id, usuario_id) REFERENCES lancamentos(id, divida_id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_operacao_estornada FOREIGN KEY (operacao_estornada_id, divida_id, usuario_id) REFERENCES operacoes_divida(id, divida_id, usuario_id) ON DELETE RESTRICT,

    CONSTRAINT chk_operacao_estorno CHECK (
        (tipo_operacao = 'Estorno' AND operacao_estornada_id IS NOT NULL AND lancamento_id IS NULL) OR
        (tipo_operacao <> 'Estorno' AND operacao_estornada_id IS NULL)
    )
);

CREATE INDEX idx_operacoes_divida_data ON operacoes_divida(divida_id, data_operacao);

CREATE OR REPLACE VIEW vw_saldo_atual_dividas AS
SELECT
    d.id AS divida_id,
    d.usuario_id,
    d.saldo_inicial
        + COALESCE(
            SUM(
                CASE
                    WHEN o.tipo_operacao = 'Acrescimo_Juros' THEN o.valor
                    WHEN o.tipo_operacao IN ('Pagamento_Juros', 'Amortizacao_Principal') THEN -o.valor
                    WHEN o.tipo_operacao = 'Estorno' AND original.tipo_operacao = 'Acrescimo_Juros' THEN -o.valor
                    WHEN o.tipo_operacao = 'Estorno' AND original.tipo_operacao IN ('Pagamento_Juros', 'Amortizacao_Principal') THEN o.valor
                    ELSE 0
                END
            ), 0
        ) AS saldo_atual
FROM dividas d
LEFT JOIN operacoes_divida o ON o.divida_id = d.id
LEFT JOIN operacoes_divida original ON original.id = o.operacao_estornada_id
GROUP BY d.id, d.usuario_id, d.saldo_inicial;

-- ==========================================
-- 7. TRIGGERS DE VALIDACAO E SNAPSHOT
-- ==========================================

CREATE OR REPLACE FUNCTION fn_lancamentos_before_insert()
RETURNS TRIGGER AS $$
DECLARE
    v_categoria_usuario_id INT;
    v_categoria_nome VARCHAR(50);
    v_grupo_nome VARCHAR(50);
    v_categoria_tipo VARCHAR(10);
BEGIN
    SELECT c.usuario_id, c.nome, g.nome, c.tipo::VARCHAR
      INTO v_categoria_usuario_id, v_categoria_nome, v_grupo_nome, v_categoria_tipo
      FROM categorias c
      JOIN grupos_financeiros g ON g.id = c.grupo_id
     WHERE c.id = NEW.categoria_id;

    IF v_categoria_usuario_id IS NOT NULL AND v_categoria_usuario_id <> NEW.usuario_id THEN
        RAISE EXCEPTION 'A categoria pertence a outro usuario.';
    END IF;

    IF v_categoria_tipo <> NEW.tipo::VARCHAR THEN
        RAISE EXCEPTION 'O tipo do lancamento deve corresponder ao tipo da categoria.';
    END IF;

    NEW.categoria_nome_historico = v_categoria_nome;
    NEW.grupo_nome_historico = v_grupo_nome;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_lancamentos_before_insert
BEFORE INSERT ON lancamentos
FOR EACH ROW EXECUTE FUNCTION fn_lancamentos_before_insert();


CREATE OR REPLACE FUNCTION fn_lancamentos_before_update()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.categoria_id <> OLD.categoria_id THEN
        RAISE EXCEPTION 'Nao altere a categoria de um lancamento existente; registre uma correcao separada.';
    END IF;

    NEW.categoria_nome_historico = OLD.categoria_nome_historico;
    NEW.grupo_nome_historico = OLD.grupo_nome_historico;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_lancamentos_before_update
BEFORE UPDATE ON lancamentos
FOR EACH ROW EXECUTE FUNCTION fn_lancamentos_before_update();


CREATE OR REPLACE FUNCTION fn_operacoes_divida_before_insert()
RETURNS TRIGGER AS $$
DECLARE
    v_tipo_original VARCHAR(30);
    v_estorno_existente INT;
BEGIN
    IF NEW.tipo_operacao = 'Estorno' THEN
        SELECT tipo_operacao::VARCHAR INTO v_tipo_original
          FROM operacoes_divida
         WHERE id = NEW.operacao_estornada_id
           AND divida_id = NEW.divida_id
           AND usuario_id = NEW.usuario_id
           FOR UPDATE;

        IF v_tipo_original = 'Estorno' THEN
            RAISE EXCEPTION 'Nao e permitido estornar outro estorno.';
        END IF;

        SELECT id INTO v_estorno_existente
          FROM operacoes_divida
         WHERE operacao_estornada_id = NEW.operacao_estornada_id
         LIMIT 1;

        IF v_estorno_existente IS NOT NULL THEN
            RAISE EXCEPTION 'Esta operacao ja possui estorno.';
        END IF;
    ELSE
        IF NEW.operacao_estornada_id IS NOT NULL THEN
            RAISE EXCEPTION 'Somente uma operacao de estorno pode referenciar a operacao estornada.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_operacoes_divida_before_insert
BEFORE INSERT ON operacoes_divida
FOR EACH ROW EXECUTE FUNCTION fn_operacoes_divida_before_insert();

-- ==========================================
-- 8. PROCEDURE PARA PAGAR UMA DIVIDA
-- ==========================================

CREATE OR REPLACE PROCEDURE sp_registrar_pagamento_divida(
    p_usuario_id INT,
    p_divida_id INT,
    p_categoria_id INT,
    p_data DATE,
    p_valor_total DECIMAL(15,2),
    p_valor_juros DECIMAL(15,2),
    p_descricao VARCHAR(150),
    p_chave_requisicao VARCHAR(64)
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_lancamento_id INT;
    v_valor_amortizacao DECIMAL(15,2);
    v_saldo_atual DECIMAL(15,2);
    v_status_divida VARCHAR(20);
    v_lancamento_existente INT;
BEGIN
    IF p_usuario_id IS NULL OR p_divida_id IS NULL OR p_categoria_id IS NULL OR p_data IS NULL
       OR p_valor_total IS NULL OR p_valor_juros IS NULL OR p_descricao IS NULL OR TRIM(p_descricao) = ''
       OR p_chave_requisicao IS NULL OR TRIM(p_chave_requisicao) = '' THEN
        RAISE EXCEPTION 'Todos os dados do pagamento devem ser informados.';
    END IF;

    IF p_valor_total <= 0 OR p_valor_juros < 0 OR p_valor_juros > p_valor_total THEN
        RAISE EXCEPTION 'Confira o valor total e a parte destinada aos juros.';
    END IF;

    v_valor_amortizacao := p_valor_total - p_valor_juros;

    SELECT status::VARCHAR INTO v_status_divida
      FROM dividas
     WHERE id = p_divida_id AND usuario_id = p_usuario_id
       FOR UPDATE;

    IF v_status_divida IS NULL THEN
        RAISE EXCEPTION 'Divida nao encontrada para este usuario.';
    END IF;

    IF v_status_divida <> 'Ativa' THEN
        RAISE EXCEPTION 'Somente dividas ativas podem receber pagamentos.';
    END IF;

    SELECT id INTO v_lancamento_existente
      FROM lancamentos
     WHERE usuario_id = p_usuario_id AND chave_requisicao = p_chave_requisicao
     LIMIT 1;

    IF v_lancamento_existente IS NOT NULL THEN
        RAISE EXCEPTION 'Esta requisicao ja foi processada; nao repita o pagamento.';
    END IF;

    SELECT saldo_atual INTO v_saldo_atual
      FROM vw_saldo_atual_dividas
     WHERE divida_id = p_divida_id AND usuario_id = p_usuario_id;

    IF p_valor_total > v_saldo_atual THEN
        RAISE EXCEPTION 'O pagamento total nao pode superar o saldo atual da divida.';
    END IF;

    INSERT INTO lancamentos (
        usuario_id, categoria_id, divida_id, chave_requisicao, data_movimentacao,
        descricao, valor, tipo, finalidade
    ) VALUES (
        p_usuario_id, p_categoria_id, p_divida_id, p_chave_requisicao, p_data,
        p_descricao, p_valor_total, 'Saida', 'Pagamento_Divida'
    ) RETURNING id INTO v_lancamento_id;

    IF p_valor_juros > 0 THEN
        INSERT INTO operacoes_divida (
            usuario_id, divida_id, lancamento_id, tipo_operacao, valor, data_operacao
        ) VALUES (
            p_usuario_id, p_divida_id, v_lancamento_id, 'Pagamento_Juros', p_valor_juros, p_data
        );
    END IF;

    IF v_valor_amortizacao > 0 THEN
        INSERT INTO operacoes_divida (
            usuario_id, divida_id, lancamento_id, tipo_operacao, valor, data_operacao
        ) VALUES (
            p_usuario_id, p_divida_id, v_lancamento_id, 'Amortizacao_Principal', v_valor_amortizacao, p_data
        );
    END IF;
    
    -- A transacao e confirmada automaticamente ao final do CALL em autocommit
    -- ou pelo COMMIT/ROLLBACK do backend quando o CALL estiver numa transacao.
END;
$$;

-- ==========================================
-- 9. NOTAS IMPORTANTES DE OPERACAO
-- ==========================================
-- Reserva: custo_essencial_mensal * meses_cobertura_desejada.
-- Juros da divida nao sao lancados automaticamente: registrar operacoes_divida.
-- Corrigir historico financeiro com estorno, sem apagar pagamentos reais.
-- Desativar usuarios com ativo = FALSE; preservar historico.
-- Backend: consultas parametrizadas, hash seguro e usuario de minimo privilegio.
-- O script preserva a modelagem original, inclusive suas restricoes e lacunas.
-- Uma transferencia Pix no credito NAO e receita; fatura paga NAO e nova despesa.

-- =================================================================================
-- 10. CONTAS BANCARIAS, CARTOES, FATURAS E PIX NO CREDITO
-- =================================================================================

CREATE TABLE contas_bancarias (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    nome VARCHAR(80) NOT NULL,
    instituicao VARCHAR(80) NULL,
    saldo_inicial DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (saldo_inicial >= 0),
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_conta_usuario UNIQUE (id, usuario_id),
    CONSTRAINT fk_conta_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT
);

CREATE TABLE cartoes_credito (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    nome VARCHAR(80) NOT NULL,
    instituicao VARCHAR(80) NULL,
    limite_total DECIMAL(15,2) NOT NULL CHECK (limite_total > 0),
    dia_fechamento SMALLINT NOT NULL CHECK (dia_fechamento BETWEEN 1 AND 31),
    dia_vencimento SMALLINT NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_cartao_usuario UNIQUE (id, usuario_id),
    CONSTRAINT fk_cartao_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT
);

CREATE TABLE faturas_cartao (
    id BIGSERIAL PRIMARY KEY,
    cartao_id INT NOT NULL,
    usuario_id INT NOT NULL,
    data_vencimento DATE NOT NULL,
    data_fechamento DATE NOT NULL,
    status tp_status_fatura NOT NULL DEFAULT 'Aberta',
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_fatura_cartao_vencimento UNIQUE (cartao_id, usuario_id, data_vencimento),
    CONSTRAINT uk_fatura_id_cartao_usuario UNIQUE (id, cartao_id, usuario_id),
    CONSTRAINT uk_fatura_id_usuario UNIQUE (id, usuario_id),
    CONSTRAINT fk_fatura_cartao_usuario FOREIGN KEY (cartao_id, usuario_id) REFERENCES cartoes_credito(id, usuario_id) ON DELETE RESTRICT
);

CREATE TABLE operacoes_pix_credito (
    id BIGSERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    conta_id INT NOT NULL,
    cartao_id INT NOT NULL,
    fatura_id BIGINT NOT NULL,
    chave_requisicao CHAR(64) NOT NULL,
    data_operacao DATE NOT NULL,
    descricao VARCHAR(150) NOT NULL,
    valor_transferido DECIMAL(15,2) NOT NULL CHECK (valor_transferido > 0),
    valor_cobrado DECIMAL(15,2) NOT NULL,
    encargos DECIMAL(15,2) NOT NULL CHECK (encargos >= 0),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_pix_credito_usuario_chave UNIQUE (usuario_id, chave_requisicao),
    CONSTRAINT uk_pix_credito_id_usuario UNIQUE (id, usuario_id),
    CONSTRAINT chk_pix_credito_valor_cobrado CHECK (valor_cobrado >= valor_transferido),
    CONSTRAINT fk_pix_credito_conta FOREIGN KEY (conta_id, usuario_id) REFERENCES contas_bancarias(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_pix_credito_cartao FOREIGN KEY (cartao_id, usuario_id) REFERENCES cartoes_credito(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_pix_credito_fatura FOREIGN KEY (fatura_id, cartao_id, usuario_id) REFERENCES faturas_cartao(id, cartao_id, usuario_id) ON DELETE RESTRICT
);

CREATE TABLE itens_fatura_cartao (
    id BIGSERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    fatura_id BIGINT NOT NULL,
    operacao_pix_id BIGINT NULL,
    tipo_item tp_tipo_item_fatura NOT NULL,
    descricao VARCHAR(150) NOT NULL,
    valor DECIMAL(15,2) NOT NULL CHECK (valor > 0),
    principal DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (principal >= 0),
    encargos DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (encargos >= 0),
    parcela_numero INT NULL,
    parcela_total INT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_item_pix_operacao UNIQUE (operacao_pix_id),
    CONSTRAINT fk_item_fatura_usuario FOREIGN KEY (fatura_id, usuario_id) REFERENCES faturas_cartao(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_item_operacao_pix FOREIGN KEY (operacao_pix_id, usuario_id) REFERENCES operacoes_pix_credito(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT chk_item_parcelas CHECK ((parcela_numero IS NULL AND parcela_total IS NULL) OR (parcela_numero BETWEEN 1 AND parcela_total AND parcela_total >= 2)),
    CONSTRAINT chk_item_composicao CHECK (principal + encargos <= valor)
);

CREATE TABLE pagamentos_fatura (
    id BIGSERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    fatura_id BIGINT NOT NULL,
    conta_id INT NOT NULL,
    chave_requisicao CHAR(64) NOT NULL,
    data_pagamento DATE NOT NULL,
    valor DECIMAL(15,2) NOT NULL CHECK (valor > 0),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_pagamento_fatura_chave UNIQUE (usuario_id, chave_requisicao),
    CONSTRAINT fk_pagamento_fatura FOREIGN KEY (fatura_id, usuario_id) REFERENCES faturas_cartao(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_pagamento_fatura_conta FOREIGN KEY (conta_id, usuario_id) REFERENCES contas_bancarias(id, usuario_id) ON DELETE RESTRICT
);

CREATE TABLE movimentacoes_conta (
    id BIGSERIAL PRIMARY KEY,
    usuario_id INT NOT NULL,
    conta_id INT NOT NULL,
    operacao_pix_id BIGINT NULL,
    fatura_id BIGINT NULL,
    tipo tp_tipo_movimentacao NOT NULL,
    descricao VARCHAR(150) NOT NULL,
    valor DECIMAL(15,2) NOT NULL CHECK (valor > 0),
    data_movimentacao DATE NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_movimentacao_pix UNIQUE (operacao_pix_id),
    CONSTRAINT fk_movimentacao_conta FOREIGN KEY (conta_id, usuario_id) REFERENCES contas_bancarias(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_movimentacao_pix FOREIGN KEY (operacao_pix_id, usuario_id) REFERENCES operacoes_pix_credito(id, usuario_id) ON DELETE RESTRICT,
    CONSTRAINT fk_movimentacao_fatura FOREIGN KEY (fatura_id, usuario_id) REFERENCES faturas_cartao(id, usuario_id) ON DELETE RESTRICT
);

CREATE INDEX idx_faturas_usuario_vencimento ON faturas_cartao(usuario_id, data_vencimento);
CREATE INDEX idx_itens_fatura_usuario ON itens_fatura_cartao(usuario_id, fatura_id);
CREATE INDEX idx_movimentacoes_conta_data ON movimentacoes_conta(usuario_id, conta_id, data_movimentacao);

-- ==========================================
-- 11. ALTER TABLES FINAIS
-- ==========================================

ALTER TABLE itens_fatura_cartao
    ADD COLUMN lancamento_id INT NULL;
ALTER TABLE itens_fatura_cartao
    ADD CONSTRAINT uk_item_lancamento UNIQUE (lancamento_id),
    ADD CONSTRAINT fk_item_lancamento_usuario
        FOREIGN KEY (lancamento_id, usuario_id)
        REFERENCES lancamentos(id, usuario_id) ON DELETE RESTRICT;


ALTER TABLE pagamentos_lancamento
    ADD COLUMN conta_id INT NULL;
ALTER TABLE pagamentos_lancamento
    ADD CONSTRAINT uk_pagamento_id_usuario UNIQUE (id, usuario_id),
    ADD CONSTRAINT fk_pagamento_conta_usuario
        FOREIGN KEY (conta_id, usuario_id)
        REFERENCES contas_bancarias(id, usuario_id) ON DELETE RESTRICT;


ALTER TABLE movimentacoes_conta
    ADD COLUMN pagamento_lancamento_id BIGINT NULL;
ALTER TABLE movimentacoes_conta
    ADD CONSTRAINT uk_movimentacao_pagamento UNIQUE (pagamento_lancamento_id),
    ADD CONSTRAINT fk_movimentacao_pagamento_usuario
        FOREIGN KEY (pagamento_lancamento_id, usuario_id)
        REFERENCES pagamentos_lancamento(id, usuario_id) ON DELETE RESTRICT;

-- Fim da recriacao atomica. Se houver erro anterior, o PostgreSQL desfaz a transacao.
COMMIT;

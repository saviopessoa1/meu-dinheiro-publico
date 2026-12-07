const FORMATO_PERIODO_MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const FORMATO_PERIODO_ANO = /^ano-\d{4}$/;
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;
const FORMATO_CHAVE = /^[A-Za-z0-9_-]{8,64}$/;

// "2026-10" ou "ano-2026" viram [data inicial, data final exclusiva]
export function calcularIntervalo(periodo) {
  if (FORMATO_PERIODO_ANO.test(periodo)) {
    const ano = Number(periodo.slice(4));
    return [`${ano}-01-01`, `${ano + 1}-01-01`];
  }
  if (FORMATO_PERIODO_MES.test(periodo)) {
    const ano = Number(periodo.slice(0, 4));
    const mes = Number(periodo.slice(5));
    const anoSeguinte = mes === 12 ? ano + 1 : ano;
    const mesSeguinte = mes === 12 ? 1 : mes + 1;
    return [`${periodo}-01`, `${anoSeguinte}-${String(mesSeguinte).padStart(2, '0')}-01`];
  }
  return null;
}

// Confere formato AAAA-MM-DD e se a data existe (recusa 2026-02-31)
export function dataValida(texto) {
  if (!FORMATO_DATA.test(texto)) return false;
  const [ano, mes, dia] = texto.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;
}

// Devolve { erro } ou { dados } já limpos
// formaPagamento: 'Unico' (padrão), 'Parcelado' (quantidade = parcelas) ou 'Fixo' (quantidade = meses)
export function validarLancamento(corpo) {
  const { chaveRequisicao, data, descricao, categoria, tipo, valor, formaPagamento, quantidade, meioPagamento } = corpo ?? {};
  const textoDescricao = String(descricao ?? '').trim();
  const valorArredondado = Math.round(Number(valor) * 100) / 100;
  const forma = formaPagamento ?? 'Unico';

  if (!dataValida(String(data ?? ''))) return { erro: 'Data inválida.' };
  if (!textoDescricao || textoDescricao.length > 150) {
    return { erro: 'A descrição é obrigatória e pode ter até 150 caracteres.' };
  }
  if (!String(categoria ?? '').trim()) return { erro: 'Informe a categoria.' };
  if (tipo !== 'Entrada' && tipo !== 'Saida') return { erro: 'O tipo deve ser Entrada ou Saida.' };
  if (!(valorArredondado > 0) || valorArredondado > 9999999999999.99) {
    return { erro: 'Informe um valor maior que zero.' };
  }
  if (chaveRequisicao != null && !FORMATO_CHAVE.test(String(chaveRequisicao))) {
    return { erro: 'Chave de requisição inválida.' };
  }
  if (!['Unico', 'Parcelado', 'Fixo'].includes(forma)) return { erro: 'Forma de lançamento inválida.' };

  const meiosAceitos = ['Pix', 'Dinheiro', 'Cartao_Debito', 'Cartao_Credito', 'Pix_Credito', 'Transferencia', 'Boleto'];
  if (tipo === 'Saida' && !meiosAceitos.includes(meioPagamento)) {
    return { erro: 'Selecione um meio de pagamento válido.' };
  }

  let quantidadeFinal = 1;
  if (forma === 'Parcelado') {
    quantidadeFinal = Number(quantidade);
    if (!Number.isInteger(quantidadeFinal) || quantidadeFinal < 2 || quantidadeFinal > 72) {
      return { erro: 'O número de parcelas deve ser um inteiro de 2 a 72.' };
    }
    if (Math.floor((valorArredondado * 100) / quantidadeFinal) < 1) {
      return { erro: 'O valor total é pequeno demais para esse número de parcelas.' };
    }
  }
  if (forma === 'Fixo') {
    quantidadeFinal = Number(quantidade);
    if (!Number.isInteger(quantidadeFinal) || quantidadeFinal < 2 || quantidadeFinal > 60) {
      return { erro: 'O número de meses deve ser um inteiro de 2 a 60.' };
    }
  }

  return {
    dados: {
      chaveRequisicao: chaveRequisicao ?? null,
      data,
      descricao: textoDescricao,
      categoria: String(categoria),
      tipo,
      valor: valorArredondado,
      formaPagamento: forma,
      meioPagamento: tipo === 'Saida' ? meioPagamento : null,
      quantidade: quantidadeFinal,
      // Só pagamentos à vista são baixados automaticamente. Crédito e boleto continuam pendentes.
      jaPago: forma === 'Unico' && tipo === 'Saida' && ['Pix', 'Dinheiro', 'Cartao_Debito', 'Transferencia'].includes(meioPagamento),
    },
  };
}
// Aceita só um mês no formato AAAA-MM (sem "ano-AAAA")
export const mesValido = (texto) => FORMATO_PERIODO_MES.test(texto);


const VALOR_MAXIMO = 9999999999999.99;
const arredondar = (numero) => Math.round(Number(numero) * 100) / 100;

// Aporte na reserva ou em uma meta
export function validarAporte(corpo) {
  const { chaveRequisicao, data, valor, descricao } = corpo ?? {};
  const valorArredondado = arredondar(valor);
  const textoDescricao = String(descricao ?? '').trim();

  if (!dataValida(String(data ?? ''))) return { erro: 'Data inválida.' };
  if (!(valorArredondado > 0) || valorArredondado > VALOR_MAXIMO) {
    return { erro: 'Informe um valor maior que zero.' };
  }
  if (textoDescricao.length > 150) return { erro: 'A descrição pode ter até 150 caracteres.' };
  if (chaveRequisicao != null && !FORMATO_CHAVE.test(String(chaveRequisicao))) {
    return { erro: 'Chave de requisição inválida.' };
  }

  return {
    dados: {
      chaveRequisicao: chaveRequisicao ?? null,
      data,
      valor: valorArredondado,
      descricao: textoDescricao,
    },
  };
}

// Criar ou editar uma meta (o prazo vem em meses, a partir de hoje)
export function validarMeta(corpo) {
  const { nome, valorAlvo, prazoMeses } = corpo ?? {};
  const textoNome = String(nome ?? '').trim();
  const valorArredondado = arredondar(valorAlvo);
  const prazo = Number(prazoMeses);

  if (!textoNome || textoNome.length > 100) {
    return { erro: 'O nome da meta é obrigatório e pode ter até 100 caracteres.' };
  }
  if (!(valorArredondado > 0) || valorArredondado > VALOR_MAXIMO) {
    return { erro: 'Informe um valor total maior que zero.' };
  }
  if (!Number.isInteger(prazo) || prazo < 1 || prazo > 600) {
    return { erro: 'O prazo deve ser um número inteiro de 1 a 600 meses.' };
  }

  return { dados: { nome: textoNome, valorAlvo: valorArredondado, prazoMeses: prazo } };
}

// Parâmetros da reserva de emergência
export function validarReserva(corpo) {
  const { perfilId, custoEssencial } = corpo ?? {};
  const custo = arredondar(custoEssencial);

  if (!Number.isInteger(Number(perfilId)) || Number(perfilId) < 1) {
    return { erro: 'Escolha o perfil de renda.' };
  }
  if (!(custo >= 0) || custo > VALOR_MAXIMO) {
    return { erro: 'Informe um custo essencial válido (zero ou mais).' };
  }

  return { dados: { perfilId: Number(perfilId), custoEssencial: custo } };
}


// Criar ou editar uma dívida. Na edição (comSaldo = false) o saldo não é enviado.
// A taxa chega em % ao mês (14 = 14%) e vai para o banco como fração (0.1400).
export function validarDivida(corpo, comSaldo = true) {
  const { credor, saldo, taxaPercentual, parcelaMinima, diaVencimento } = corpo ?? {};
  const textoCredor = String(credor ?? '').trim();
  const saldoArredondado = arredondar(saldo);
  const taxa = arredondar(taxaPercentual);
  const parcela = arredondar(parcelaMinima);
  const dia = Number(diaVencimento);

  if (!textoCredor || textoCredor.length > 100) {
    return { erro: 'O nome da dívida é obrigatório e pode ter até 100 caracteres.' };
  }
  if (comSaldo && (!(saldoArredondado > 0) || saldoArredondado > VALOR_MAXIMO)) {
    return { erro: 'Informe um saldo devedor maior que zero.' };
  }
  if (!(taxa >= 0) || taxa > 999.99) {
    return { erro: 'A taxa de juros deve ficar entre 0% e 999,99% ao mês.' };
  }
  if (!(parcela >= 0) || parcela > VALOR_MAXIMO) {
    return { erro: 'Informe uma parcela mínima válida (zero ou mais).' };
  }
  if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
    return { erro: 'O dia de vencimento deve ser de 1 a 31.' };
  }

  return {
    dados: {
      credor: textoCredor,
      saldo: saldoArredondado,
      taxaDecimal: Number((taxa / 100).toFixed(4)),
      parcelaMinima: parcela,
      diaVencimento: dia,
    },
  };
}

// Pagamento de dívida: valorJuros é a parte do valor pago que foi juros (o resto abate o principal)
export function validarPagamentoDivida(corpo) {
  const { chaveRequisicao, data, valorTotal, valorJuros, descricao } = corpo ?? {};
  const total = arredondar(valorTotal);
  const juros = arredondar(valorJuros ?? 0);
  const textoDescricao = String(descricao ?? '').trim();

  if (!FORMATO_CHAVE.test(String(chaveRequisicao ?? ''))) return { erro: 'Chave de requisição inválida.' };
  if (!dataValida(String(data ?? ''))) return { erro: 'Data inválida.' };
  if (!(total > 0) || total > VALOR_MAXIMO) return { erro: 'Informe um valor pago maior que zero.' };
  if (!(juros >= 0) || juros > total) {
    return { erro: 'A parte de juros não pode ser negativa nem maior que o valor pago.' };
  }
  if (textoDescricao.length > 150) return { erro: 'A descrição pode ter até 150 caracteres.' };

  return {
    dados: {
      chaveRequisicao: String(chaveRequisicao),
      data,
      valorTotal: total,
      valorJuros: juros,
      descricao: textoDescricao,
    },
  };
}

// Tela de login 

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const TAMANHO_MINIMO_DA_SENHA = 8;
const TAMANHO_MAXIMO_DA_SENHA = 128;

const limparEmail = (email) => String(email ?? '').trim().toLowerCase();
const emailValido = (email) => FORMATO_EMAIL.test(email) && email.length <= 150;

// Login: o e-mail vai em minúsculas; a senha é usada exatamente como foi digitada
export function validarEntrada(corpo) {
  const { email, senha } = corpo ?? {};
  const emailLimpo = limparEmail(email);

  if (!emailValido(emailLimpo)) return { erro: 'Informe um e-mail válido.' };
  if (typeof senha !== 'string' || senha.length === 0 || senha.length > TAMANHO_MAXIMO_DA_SENHA) {
    return { erro: 'Informe a senha.' };
  }
  return { dados: { email: emailLimpo, senha } };
}

// Criar conta
export function validarCadastro(corpo) {
  const { nome, email, senha } = corpo ?? {};
  const nomeLimpo = String(nome ?? '').trim();
  const emailLimpo = limparEmail(email);

  if (!nomeLimpo || nomeLimpo.length > 100) {
    return { erro: 'Informe como prefere ser chamado (até 100 caracteres).' };
  }
  if (!emailValido(emailLimpo)) return { erro: 'Informe um e-mail válido.' };
  if (
    typeof senha !== 'string' ||
    senha.length < TAMANHO_MINIMO_DA_SENHA ||
    senha.length > TAMANHO_MAXIMO_DA_SENHA
  ) {
    return { erro: `A senha deve ter de ${TAMANHO_MINIMO_DA_SENHA} a ${TAMANHO_MAXIMO_DA_SENHA} caracteres.` };
  }
  return { dados: { nome: nomeLimpo, email: emailLimpo, senha } };
}
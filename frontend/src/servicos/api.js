const URL_DA_API = import.meta.env.VITE_URL_DA_API;

// Função que o App registra para ser avisado quando o servidor disser "sessão expirada" (401)
let aoSessaoExpirar = null;
export const definirAoSessaoExpirar = (funcao) => {
  aoSessaoExpirar = funcao;
};

async function fazerRequisicao(caminho, opcoes = {}) {
  let resposta;
  try {
    resposta = await fetch(`${URL_DA_API}${caminho}`, {
      credentials: 'include', // envia o cookie de sessão junto com o pedido
      headers: { 'Content-Type': 'application/json' },
      ...opcoes,
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Confira se o backend está rodando.');
  }

  if (!resposta.ok) {
    // O servidor devolve { erro: "mensagem" }; usamos essa mensagem quando existir
    const corpo = await resposta.json().catch(() => ({}));

    // 401 fora das rotas de login: a sessão acabou, então volta para a tela de entrada
    if (resposta.status === 401 && !caminho.startsWith('/api/auth/') && aoSessaoExpirar) {
      aoSessaoExpirar();
    }
    throw new Error(corpo.erro || `Erro ${resposta.status} em ${caminho}`);
  }
  return resposta.json();
}

export const api = {
  // Consultar dados (GET)
  buscar: (caminho) => fazerRequisicao(caminho),
  // Enviar dados novos (POST)
  enviar: (caminho, corpo) =>
    fazerRequisicao(caminho, { method: 'POST', body: JSON.stringify(corpo) }),
  // Alterar dados que já existem (PUT)
  alterar: (caminho, corpo) =>
    fazerRequisicao(caminho, { method: 'PUT', body: JSON.stringify(corpo) }),
  // Remover (DELETE)
  remover: (caminho) => fazerRequisicao(caminho, { method: 'DELETE' }),
};
// Mesmas categorias e grupos da planilha (e do banco). Valores de "tipo": 'Entrada' ou 'Saida'.
export const CATEGORIAS = [
  { nome: 'Mercado', tipo: 'Saida', grupo: 'Necessidade', descricaoGrupo: '50% essencial' },
  { nome: 'Renda', tipo: 'Entrada', grupo: 'Entrada', descricaoGrupo: 'Receita líquida' },
  { nome: 'Moradia', tipo: 'Saida', grupo: 'Necessidade', descricaoGrupo: '50% essencial' },
  { nome: 'Contas e serviços', tipo: 'Saida', grupo: 'Necessidade', descricaoGrupo: '50% essencial' },
  { nome: 'Transporte', tipo: 'Saida', grupo: 'Necessidade', descricaoGrupo: '50% essencial' },
  { nome: 'Saúde', tipo: 'Saida', grupo: 'Necessidade', descricaoGrupo: '50% essencial' },
  { nome: 'Assinaturas', tipo: 'Saida', grupo: 'Desejo', descricaoGrupo: '30% estilo de vida' },
  { nome: 'Lazer', tipo: 'Saida', grupo: 'Desejo', descricaoGrupo: '30% estilo de vida' },
  { nome: 'Compras', tipo: 'Saida', grupo: 'Desejo', descricaoGrupo: '30% estilo de vida' },
  { nome: 'Dívidas e parcelas', tipo: 'Saida', grupo: 'Futuro', descricaoGrupo: '20% amortização e metas' },
  { nome: 'Reserva e metas', tipo: 'Saida', grupo: 'Futuro', descricaoGrupo: '20% reserva e investimentos' },
];

export const buscarCategoria = (nome) => CATEGORIAS.find((categoria) => categoria.nome === nome);

// Cores da etiqueta de cada grupo
export const ESTILO_GRUPO = {
  Entrada: 'bg-surface-container-high text-on-surface-variant',
  Necessidade: 'bg-surface-variant text-primary',
  Desejo: 'bg-primary-fixed text-primary',
  Futuro: 'bg-secondary-container text-on-secondary-container',
};

export const ROTULO_TIPO = { Entrada: 'Entrada', Saida: 'Saída' };

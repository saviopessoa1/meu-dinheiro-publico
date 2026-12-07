import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// scrypt já vem com o Node: não precisa instalar nada. A senha nunca é guardada, só este "hash".
const derivarChave = promisify(scrypt);

const CUSTO = 16384;
const BLOCO = 8;
const PARALELISMO = 1;
const TAMANHO_DA_CHAVE = 64;

// Gera algo como: scrypt$16384$8$1$<sal>$<hash>  (cada senha tem um sal aleatório próprio)
export async function gerarHashDaSenha(senha) {
  const sal = randomBytes(16);
  const chave = await derivarChave(senha, sal, TAMANHO_DA_CHAVE, { N: CUSTO, r: BLOCO, p: PARALELISMO });
  return ['scrypt', CUSTO, BLOCO, PARALELISMO, sal.toString('hex'), chave.toString('hex')].join('$');
}

export async function conferirSenha(senha, hashGuardado) {
  try {
    const partes = String(hashGuardado ?? '').split('$');
    if (partes.length !== 6 || partes[0] !== 'scrypt') return false;

    const [, custo, bloco, paralelismo, salHex, chaveHex] = partes;
    const chaveEsperada = Buffer.from(chaveHex, 'hex');
    const chave = await derivarChave(senha, Buffer.from(salHex, 'hex'), chaveEsperada.length, {
      N: Number(custo),
      r: Number(bloco),
      p: Number(paralelismo),
    });
    return chave.length === chaveEsperada.length && timingSafeEqual(chave, chaveEsperada);
  } catch {
    return false;
  }
}

// Usado quando o e-mail não existe: gasta o mesmo tempo de uma conferência real,
// para ninguém descobrir quais e-mails estão cadastrados medindo o tempo da resposta
let hashDeMentira = null;
export async function obterHashDeMentira() {
  if (!hashDeMentira) hashDeMentira = await gerarHashDaSenha(randomBytes(16).toString('hex'));
  return hashDeMentira;
}
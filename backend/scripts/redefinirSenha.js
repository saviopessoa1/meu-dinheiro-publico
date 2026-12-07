// Uso: npm run redefinir-senha -- seu@email.com
// Como o app roda no seu computador, é por aqui que se troca uma senha esquecida.
import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { conexoesBanco } from '../db.js';
import { gerarHashDaSenha } from '../senhas.js';
import { TAMANHO_MINIMO_DA_SENHA } from '../validacoes.js';

const email = String(process.argv[2] ?? '').trim().toLowerCase();
if (!email) {
  console.log('Uso: npm run redefinir-senha -- seu@email.com');
  process.exit(1);
}

const entrada = readline.createInterface({ input: stdin, output: stdout });
const senha = await entrada.question('Nova senha (ela aparece na tela enquanto você digita): ');
entrada.close();

if (senha.length < TAMANHO_MINIMO_DA_SENHA) {
  console.log(`A senha precisa ter pelo menos ${TAMANHO_MINIMO_DA_SENHA} caracteres.`);
  process.exit(1);
}

const [resultado] = await conexoesBanco.query('UPDATE usuarios SET senha_hash = ? WHERE email = ?', [
  await gerarHashDaSenha(senha),
  email,
]);
console.log(resultado.affectedRows === 1 ? 'Senha redefinida com sucesso.' : 'Nenhum usuário com esse e-mail.');
await conexoesBanco.end();
import Icone from '../Icone';

const AVISOS = [
  {
    icone: 'check_circle',
    corIcone: 'text-secondary',
    texto: 'Os valores de exemplo são fictícios. Apague-os quando quiser e insira os seus próprios dados reais.',
  },
  {
    icone: 'error',
    corIcone: 'text-tertiary',
    texto: 'Nunca escreva senhas, números de cartão, CPF ou chaves Pix nas anotações do sistema.',
  },
  {
    icone: 'smart_toy',
    corIcone: 'text-primary',
    texto:
      'Para categorizar um extrato com Inteligência Artificial, anonimize antes (remova nomes completos, CPF e conta bancária).',
  },
  {
    icone: 'info',
    corIcone: 'text-on-surface-variant',
    texto:
      'Conteúdo estritamente educativo. O Meu Dinheiro não faz recomendações de investimento nem presta consultoria financeira.',
  },
];

export default function AvisosPrivacidade() {
  return (
    <section className="bg-surface-container rounded-xl p-space-lg lg:p-space-xl shadow-sm relative overflow-hidden">
      <div className="flex flex-col gap-space-md relative z-10">
        <div className="flex items-center gap-space-sm">
          <div className="w-10 h-10 rounded-lg bg-surface-container-lowest text-primary flex items-center justify-center shrink-0 shadow-sm">
            <Icone nome="shield" className="text-[22px]" />
          </div>
          <div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Avisos importantes &amp; Privacidade</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Segurança em primeiro lugar para você registrar suas informações com confiança.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md pt-space-xs">
          {AVISOS.map((aviso) => (
            <div
              key={aviso.icone}
              className="flex items-start gap-space-sm bg-surface-container-lowest/80 rounded-lg p-space-md"
            >
              <Icone nome={aviso.icone} className={`${aviso.corIcone} text-[20px] shrink-0 mt-0.5`} />
              <p className="font-body-md text-body-md text-on-surface">{aviso.texto}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

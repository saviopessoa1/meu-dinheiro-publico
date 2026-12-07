import CabecalhoGuia from '../componentes/comoUsar/CabecalhoGuia';
import PassoAPasso from '../componentes/comoUsar/PassoAPasso';
import LegendaCores from '../componentes/comoUsar/LegendaCores';
import AvisosPrivacidade from '../componentes/comoUsar/AvisosPrivacidade';
import ChamadaFinal from '../componentes/comoUsar/ChamadaFinal';

export default function ComoUsar({ onNavegar }) {
  return (
    <div className="flex flex-col gap-y-space-xl pb-space-xl">
      <CabecalhoGuia />
      <PassoAPasso onNavegar={onNavegar} />
      <LegendaCores />
      <AvisosPrivacidade />
      <ChamadaFinal onComecar={() => onNavegar('lancamentos')} />
    </div>
  );
}

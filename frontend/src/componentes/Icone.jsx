export default function Icone({ nome, className = '', title }) {
  return (
    <span className={`material-symbols-outlined ${className}`} title={title}>
      {nome}
    </span>
  );
}

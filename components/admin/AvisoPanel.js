const AVISOS = {
  "servicio-creado": "Servicio creado correctamente.",
  "servicio-editado": "Servicio actualizado correctamente.",
  "barbero-creado": "Barbero creado correctamente.",
  "barbero-editado": "Barbero actualizado correctamente.",
};

export default function AvisoPanel({ aviso }) {
  if (!aviso || !AVISOS[aviso]) {
    return null;
  }
  return (
    <div className="alert alert-success" role="alert">
      {AVISOS[aviso]}
    </div>
  );
}

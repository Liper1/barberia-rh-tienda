"use client";
import { useEffect, useState } from "react";
import { obtenerHorarios, agregarHorario, eliminarHorario, DIAS, textoDia } from "@/data/barberos";
import { aMinutos } from "@/data/citas";
import { textoDelError } from "@/data/api";
import MensajeError from "@/components/tienda/MensajeError";

export default function HorariosBarbero({ barberoId }) {
  const [horarios, setHorarios] = useState([]);
  const [nuevo, setNuevo] = useState({ diaSemana: "LUNES", horaInicio: "09:00", horaFin: "18:00" });
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarDatos() {
      setHorarios(await obtenerHorarios(barberoId));
    }
    cargarDatos();
  }, [barberoId]);

  async function agregar(e) {
    e.preventDefault();
    setError("");
    if (!nuevo.horaInicio || !nuevo.horaFin || aMinutos(nuevo.horaFin) <= aMinutos(nuevo.horaInicio)) {
      setError("La hora de término debe ser posterior a la de inicio.");
      return;
    }
    const resultado = await agregarHorario(barberoId, nuevo);
    if (!resultado.ok) {
      setError(textoDelError(resultado));
      return;
    }
    setHorarios(await obtenerHorarios(barberoId));
  }

  async function quitar(horario) {
    const resultado = await eliminarHorario(horario.id);
    if (!resultado.ok) {
      setError(textoDelError(resultado));
      return;
    }
    setHorarios(await obtenerHorarios(barberoId));
  }

  const ordenados = [...horarios].sort((a, b) => DIAS.indexOf(a.diaSemana) - DIAS.indexOf(b.diaSemana));

  return (
    <div>
      <h2 className="h4 mb-3">Horario semanal</h2>
      <MensajeError mensaje={error} />
      {ordenados.length === 0 ? (
        <p className="text-body-secondary">Sin horario: no aparecerán horas para agendar con este barbero.</p>
      ) : (
        <table className="table table-sm align-middle">
          <tbody>
            {ordenados.map((h) => (
              <tr key={h.id}>
                <td>{textoDia(h.diaSemana)}</td>
                <td>
                  {String(h.horaInicio).substring(0, 5)} a {String(h.horaFin).substring(0, 5)}
                </td>
                <td className="text-end">
                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => quitar(h)}>
                    Quitar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <form className="row g-2 align-items-end" onSubmit={agregar} noValidate>
        <div className="col-12 col-sm-4">
          <label htmlFor="diaSemana" className="form-label">
            Día
          </label>
          <select id="diaSemana" className="form-select" value={nuevo.diaSemana} onChange={(e) => setNuevo({ ...nuevo, diaSemana: e.target.value })}>
            {DIAS.map((dia) => (
              <option key={dia} value={dia}>
                {textoDia(dia)}
              </option>
            ))}
          </select>
        </div>
        <div className="col-6 col-sm-3">
          <label htmlFor="horaInicio" className="form-label">
            Desde
          </label>
          <input id="horaInicio" type="time" className="form-control" value={nuevo.horaInicio} onChange={(e) => setNuevo({ ...nuevo, horaInicio: e.target.value })} />
        </div>
        <div className="col-6 col-sm-3">
          <label htmlFor="horaFin" className="form-label">
            Hasta
          </label>
          <input id="horaFin" type="time" className="form-control" value={nuevo.horaFin} onChange={(e) => setNuevo({ ...nuevo, horaFin: e.target.value })} />
        </div>
        <div className="col-12 col-sm-2">
          <button type="submit" className="btn btn-primary w-100">
            Agregar
          </button>
        </div>
      </form>
    </div>
  );
}

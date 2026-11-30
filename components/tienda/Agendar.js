"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerServiciosActivos } from "@/data/servicios";
import { obtenerBarberosActivos, obtenerHorarios, nombreBarbero } from "@/data/barberos";
import { obtenerHorasOcupadas, horasDisponibles, crearCita, fechaDeHoy } from "@/data/citas";
import { textoDelError } from "@/data/api";
import { obtenerSesion } from "@/data/sesion";
import { puede } from "@/lib/permisos";
import { formatearPrecio } from "@/lib/validaciones";
import MensajeError from "./MensajeError";

export default function Agendar() {
  const [servicios, setServicios] = useState([]);
  const [barberos, setBarberos] = useState([]);
  const [eleccion, setEleccion] = useState({ servicioId: "", barberoId: "", fecha: "", hora: "", observaciones: "" });
  const [horas, setHoras] = useState([]);
  const [buscandoHoras, setBuscandoHoras] = useState(false);
  const [sesion, setSesion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    async function cargarDatos() {
      const consulta = new URLSearchParams(window.location.search);
      const [listaServicios, listaBarberos] = await Promise.all([obtenerServiciosActivos(), obtenerBarberosActivos()]);
      setServicios(listaServicios);
      setBarberos(listaBarberos);
      setEleccion({
        servicioId: consulta.get("servicio") || "",
        barberoId: consulta.get("barbero") || "",
        fecha: consulta.get("fecha") || "",
        hora: consulta.get("hora") || "",
        observaciones: "",
      });
      setSesion(obtenerSesion());
      setCargando(false);
    }
    cargarDatos();
  }, []);

  const servicio = servicios.find((s) => String(s.id) === String(eleccion.servicioId)) || null;
  const barbero = barberos.find((b) => String(b.id) === String(eleccion.barberoId)) || null;

  useEffect(() => {
    if (!eleccion.barberoId || !eleccion.fecha || servicio === null) {
      return;
    }
    let vigente = true;
    async function buscar() {
      setBuscandoHoras(true);
      const [horarios, ocupadas] = await Promise.all([
        obtenerHorarios(eleccion.barberoId),
        obtenerHorasOcupadas(eleccion.barberoId, eleccion.fecha),
      ]);
      if (vigente) {
        setHoras(horasDisponibles(horarios, eleccion.fecha, servicio.duracion, ocupadas));
        setBuscandoHoras(false);
      }
    }
    buscar();
    return () => {
      vigente = false;
    };
  }, [eleccion.barberoId, eleccion.fecha, servicio]);

  function elegir(campo, valor) {
    const nueva = { ...eleccion, [campo]: valor };
    if (campo !== "hora" && campo !== "observaciones") {
      nueva.hora = "";
    }
    setEleccion(nueva);
    setError("");
  }

  async function confirmar() {
    setError("");
    if (sesion === null) {
      const volver =
        "/agendar?servicio=" + eleccion.servicioId + "&barbero=" + eleccion.barberoId + "&fecha=" + eleccion.fecha + "&hora=" + eleccion.hora;
      window.location.href = "/login?volver=" + encodeURIComponent(volver);
      return;
    }
    setEnviando(true);
    const resultado = await crearCita(eleccion);
    setEnviando(false);
    if (!resultado.ok) {
      setError(textoDelError(resultado));
      return;
    }
    window.location.href = "/pagar/" + resultado.datos.id;
  }

  if (cargando) {
    return <p>Cargando…</p>;
  }

  if (sesion !== null && !puede(sesion, "agendar")) {
    return (
      <div className="alert alert-warning">
        Las horas se agendan con una cuenta de cliente. Con tu cuenta puedes revisar las citas en el <Link href="/admin/citas">panel</Link>.
      </div>
    );
  }

  const horasMostradas = eleccion.barberoId && eleccion.fecha && servicio !== null ? horas : [];
  const horaValida = eleccion.hora !== "" && horasMostradas.includes(eleccion.hora);
  const listo = servicio !== null && barbero !== null && eleccion.fecha !== "" && horaValida;

  return (
    <div className="row g-4 g-lg-5">
      <div className="col-12 col-lg-8">
        <h2 className="h4 mb-3">1. Servicio</h2>
        <select
          className="form-select mb-4"
          aria-label="Servicio"
          value={eleccion.servicioId}
          onChange={(e) => elegir("servicioId", e.target.value)}
        >
          <option value="">Elige un servicio</option>
          {servicios.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre} · {s.duracion} min · {formatearPrecio(s.precio)}
            </option>
          ))}
        </select>

        <h2 className="h4 mb-3">2. Barbero</h2>
        <div className="d-flex flex-wrap gap-2 mb-4">
          {barberos.map((b) => (
            <button
              key={b.id}
              type="button"
              aria-pressed={String(b.id) === String(eleccion.barberoId)}
              className={"btn " + (String(b.id) === String(eleccion.barberoId) ? "btn-dark" : "btn-outline-dark")}
              onClick={() => elegir("barberoId", String(b.id))}
            >
              {nombreBarbero(b)}
            </button>
          ))}
        </div>

        <h2 className="h4 mb-3">3. Fecha</h2>
        <input
          type="date"
          className="form-control mb-4"
          aria-label="Fecha"
          min={fechaDeHoy()}
          value={eleccion.fecha}
          onChange={(e) => elegir("fecha", e.target.value)}
        />

        <h2 className="h4 mb-3">4. Hora</h2>
        {!(servicio && barbero && eleccion.fecha) && <p className="text-body-secondary">Elige servicio, barbero y fecha para ver las horas libres.</p>}
        {servicio && barbero && eleccion.fecha && buscandoHoras && <p>Buscando horas…</p>}
        {servicio && barbero && eleccion.fecha && !buscandoHoras && horasMostradas.length === 0 && (
          <p className="text-body-secondary">{nombreBarbero(barbero)} no tiene horas libres ese día. Prueba con otra fecha u otro barbero.</p>
        )}
        {!buscandoHoras && horasMostradas.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mb-4">
            {horasMostradas.map((hora) => (
              <button
                key={hora}
                type="button"
                aria-pressed={hora === eleccion.hora}
                className={"btn btn-sm " + (hora === eleccion.hora ? "btn-primary" : "btn-outline-primary")}
                onClick={() => elegir("hora", hora)}
              >
                {hora}
              </button>
            ))}
          </div>
        )}

        <label htmlFor="observaciones" className="form-label mt-2">
          Comentario para el barbero (opcional)
        </label>
        <textarea
          id="observaciones"
          className="form-control"
          rows="2"
          maxLength="250"
          value={eleccion.observaciones}
          onChange={(e) => elegir("observaciones", e.target.value)}
        />
      </div>

      <div className="col-12 col-lg-4">
        <div className="resumen-panel ps-3">
          <h2 className="h4 mb-3">Tu hora</h2>
          <p className="mb-1">{servicio ? servicio.nombre : "Sin servicio"}</p>
          <p className="mb-1">{barbero ? "Con " + nombreBarbero(barbero) : "Sin barbero"}</p>
          <p className="mb-1">{eleccion.fecha ? eleccion.fecha.split("-").reverse().join("-") : "Sin fecha"}{horaValida ? " a las " + eleccion.hora : ""}</p>
          {servicio && <p className="fs-4 fw-bold mt-3">{formatearPrecio(servicio.precio)}</p>}
          <MensajeError mensaje={error} />
          <button type="button" className="btn btn-primary w-100" disabled={!listo || enviando} onClick={confirmar}>
            {enviando ? "Reservando…" : sesion === null ? "Inicia sesión para confirmar" : "Confirmar y pagar"}
          </button>
          <p className="small text-body-secondary mt-2">La hora queda reservada al confirmar y se confirma cuando el pago se aprueba.</p>
        </div>
      </div>
    </div>
  );
}

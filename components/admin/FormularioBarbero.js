"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerBarbero, obtenerEspecialidades, crearBarbero, actualizarBarbero } from "@/data/barberos";
import { textoDelError, erroresPorCampo } from "@/data/api";
import { validarRut } from "@/lib/validaciones";
import Campo from "@/components/tienda/Campo";
import MensajeError from "@/components/tienda/MensajeError";
import AvisoPanel from "./AvisoPanel";
import HorariosBarbero from "./HorariosBarbero";

export function validarBarbero(datos) {
  const errores = {};
  if (!validarRut(datos.rut)) errores.rut = "El RUT no es válido.";
  if (!datos.nombres || datos.nombres.trim() === "") errores.nombres = "Los nombres son obligatorios.";
  if (!datos.apellidos || datos.apellidos.trim() === "") errores.apellidos = "Los apellidos son obligatorios.";
  if (datos.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email.trim())) errores.email = "El correo no es válido.";
  if (!datos.especialidadId) errores.especialidadId = "Elige una especialidad.";
  return errores;
}

export default function FormularioBarbero({ id, aviso }) {
  const [datos, setDatos] = useState({ rut: "", nombres: "", apellidos: "", telefono: "", email: "", especialidadId: "", activo: true });
  const [especialidades, setEspecialidades] = useState([]);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      setEspecialidades(await obtenerEspecialidades());
      if (id) {
        const barbero = await obtenerBarbero(id);
        if (barbero === null) {
          setMensaje("No existe el barbero.");
        } else {
          setDatos({
            rut: barbero.rut || "",
            nombres: barbero.nombres || "",
            apellidos: barbero.apellidos || "",
            telefono: barbero.telefono || "",
            email: barbero.email || "",
            especialidadId: barbero.especialidad ? String(barbero.especialidad.id) : "",
            activo: barbero.activo !== false,
          });
        }
      }
      setCargando(false);
    }
    cargarDatos();
  }, [id]);

  function cambiarCampo(nombre, valor) {
    setDatos({ ...datos, [nombre]: valor });
  }

  async function guardar(e) {
    e.preventDefault();
    const nuevosErrores = validarBarbero(datos);
    setErrores(nuevosErrores);
    setMensaje("");
    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }
    const resultado = id ? await actualizarBarbero(id, datos) : await crearBarbero(datos);
    if (!resultado.ok) {
      setMensaje(textoDelError(resultado));
      setErrores(erroresPorCampo(resultado));
      return;
    }
    if (id) {
      window.location.href = "/admin/barberos/" + id + "?aviso=barbero-editado";
    } else {
      window.location.href = "/admin/barberos/" + resultado.datos.id + "?aviso=barbero-creado";
    }
  }

  if (cargando) {
    return <p>Cargando…</p>;
  }

  return (
    <div className="row g-4 g-lg-5">
      <form className="col-12 col-xl-6" onSubmit={guardar} noValidate>
        <AvisoPanel aviso={aviso} />
        <h1 className="h3 mb-3">{id ? "Editar barbero" : "Nuevo barbero"}</h1>
        <MensajeError mensaje={mensaje} />
        <Campo etiqueta="RUT" nombre="rut" valor={datos.rut} onChange={cambiarCampo} error={errores.rut} placeholder="12345678-9" />
        <div className="row">
          <div className="col-12 col-md-6">
            <Campo etiqueta="Nombres" nombre="nombres" valor={datos.nombres} onChange={cambiarCampo} error={errores.nombres} />
          </div>
          <div className="col-12 col-md-6">
            <Campo etiqueta="Apellidos" nombre="apellidos" valor={datos.apellidos} onChange={cambiarCampo} error={errores.apellidos} />
          </div>
        </div>
        <div className="row">
          <div className="col-12 col-md-6">
            <Campo etiqueta="Teléfono" nombre="telefono" tipo="tel" valor={datos.telefono} onChange={cambiarCampo} error={errores.telefono} />
          </div>
          <div className="col-12 col-md-6">
            <Campo etiqueta="Correo" nombre="email" tipo="email" valor={datos.email} onChange={cambiarCampo} error={errores.email} />
          </div>
        </div>
        <div className="mb-3">
          <label htmlFor="especialidadId" className="form-label">
            Especialidad
          </label>
          <select
            id="especialidadId"
            className={"form-select" + (errores.especialidadId || errores.especialidad ? " is-invalid" : "")}
            value={datos.especialidadId}
            onChange={(e) => cambiarCampo("especialidadId", e.target.value)}
          >
            <option value="">Elige una especialidad</option>
            {especialidades.map((esp) => (
              <option key={esp.id} value={esp.id}>
                {esp.nombre}
              </option>
            ))}
          </select>
          {(errores.especialidadId || errores.especialidad) && <div className="invalid-feedback">{errores.especialidadId || errores.especialidad}</div>}
        </div>
        <div className="form-check mb-3">
          <input id="activo" type="checkbox" className="form-check-input" checked={datos.activo} onChange={(e) => cambiarCampo("activo", e.target.checked)} />
          <label htmlFor="activo" className="form-check-label">
            Activo (aparece al agendar)
          </label>
        </div>
        <button type="submit" className="btn btn-primary me-2">
          Guardar
        </button>
        <Link href="/admin/barberos" className="btn btn-outline-dark">
          Volver
        </Link>
      </form>
      {id && (
        <div className="col-12 col-xl-6">
          <HorariosBarbero barberoId={id} />
        </div>
      )}
    </div>
  );
}

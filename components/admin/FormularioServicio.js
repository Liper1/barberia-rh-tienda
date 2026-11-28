"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerServicio, obtenerCategorias, crearServicio, actualizarServicio } from "@/data/servicios";
import { textoDelError, erroresPorCampo } from "@/data/api";
import Campo from "@/components/tienda/Campo";
import MensajeError from "@/components/tienda/MensajeError";

export function validarServicio(datos) {
  const errores = {};
  if (!datos.nombre || datos.nombre.trim() === "") errores.nombre = "El nombre es obligatorio.";
  if (!(Number(datos.duracion) > 0)) errores.duracion = "La duración debe ser mayor que 0.";
  if (!(Number(datos.precio) > 0)) errores.precio = "El precio debe ser mayor que 0.";
  if (!datos.categoriaId) errores.categoriaId = "Elige una categoría.";
  return errores;
}

export default function FormularioServicio({ id }) {
  const [datos, setDatos] = useState({ nombre: "", descripcion: "", duracion: "", precio: "", categoriaId: "", activo: true });
  const [categorias, setCategorias] = useState([]);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      setCategorias(await obtenerCategorias());
      if (id) {
        const servicio = await obtenerServicio(id);
        if (servicio === null) {
          setMensaje("No existe el servicio.");
        } else {
          setDatos({
            nombre: servicio.nombre || "",
            descripcion: servicio.descripcion || "",
            duracion: String(servicio.duracion || ""),
            precio: String(servicio.precio || ""),
            categoriaId: servicio.categoria ? String(servicio.categoria.id) : "",
            activo: servicio.activo !== false,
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
    const nuevosErrores = validarServicio(datos);
    setErrores(nuevosErrores);
    setMensaje("");
    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }
    const resultado = id ? await actualizarServicio(id, datos) : await crearServicio(datos);
    if (!resultado.ok) {
      setMensaje(textoDelError(resultado));
      setErrores(erroresPorCampo(resultado));
      return;
    }
    window.location.href = "/admin/servicios?aviso=" + (id ? "servicio-editado" : "servicio-creado");
  }

  if (cargando) {
    return <p>Cargando…</p>;
  }

  return (
    <form className="col-12 col-lg-8" onSubmit={guardar} noValidate>
      <h1 className="h3 mb-3">{id ? "Editar servicio" : "Nuevo servicio"}</h1>
      <MensajeError mensaje={mensaje} />
      <Campo etiqueta="Nombre" nombre="nombre" valor={datos.nombre} onChange={cambiarCampo} error={errores.nombre} />
      <div className="mb-3">
        <label htmlFor="descripcion" className="form-label">
          Descripción
        </label>
        <textarea
          id="descripcion"
          className={"form-control" + (errores.descripcion ? " is-invalid" : "")}
          rows="3"
          value={datos.descripcion}
          onChange={(e) => cambiarCampo("descripcion", e.target.value)}
        />
        {errores.descripcion && <div className="invalid-feedback">{errores.descripcion}</div>}
      </div>
      <div className="row">
        <div className="col-6">
          <Campo etiqueta="Duración (min)" nombre="duracion" tipo="number" valor={datos.duracion} onChange={cambiarCampo} error={errores.duracion} />
        </div>
        <div className="col-6">
          <Campo etiqueta="Precio (CLP)" nombre="precio" tipo="number" valor={datos.precio} onChange={cambiarCampo} error={errores.precio} />
        </div>
      </div>
      <div className="mb-3">
        <label htmlFor="categoriaId" className="form-label">
          Categoría
        </label>
        <select
          id="categoriaId"
          className={"form-select" + (errores.categoriaId ? " is-invalid" : "")}
          value={datos.categoriaId}
          onChange={(e) => cambiarCampo("categoriaId", e.target.value)}
        >
          <option value="">Elige una categoría</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
        {errores.categoriaId && <div className="invalid-feedback">{errores.categoriaId}</div>}
      </div>
      <div className="form-check mb-3">
        <input id="activo" type="checkbox" className="form-check-input" checked={datos.activo} onChange={(e) => cambiarCampo("activo", e.target.checked)} />
        <label htmlFor="activo" className="form-check-label">
          Activo (se puede agendar)
        </label>
      </div>
      <button type="submit" className="btn btn-primary me-2">
        Guardar
      </button>
      <Link href="/admin/servicios" className="btn btn-outline-dark">
        Cancelar
      </Link>
    </form>
  );
}

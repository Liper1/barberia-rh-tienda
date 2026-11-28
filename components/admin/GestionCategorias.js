"use client";
import { useEffect, useState } from "react";
import { obtenerCategorias, obtenerServicios, nombreCategoria, crearCategoria } from "@/data/servicios";
import { textoDelError } from "@/data/api";

export default function GestionCategorias() {
  const [categorias, setCategorias] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [nombre, setNombre] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [esError, setEsError] = useState(false);

  useEffect(() => {
    async function cargarDatos() {
      const [listaCategorias, listaServicios] = await Promise.all([obtenerCategorias(), obtenerServicios()]);
      setCategorias(listaCategorias);
      setServicios(listaServicios);
    }
    cargarDatos();
  }, []);

  async function agregar(e) {
    e.preventDefault();
    if (nombre.trim() === "") {
      setEsError(true);
      setMensaje("Escribe el nombre de la categoría.");
      return;
    }
    const resultado = await crearCategoria(nombre);
    if (!resultado.ok) {
      setEsError(true);
      setMensaje(textoDelError(resultado));
      return;
    }
    setEsError(false);
    setMensaje("Categoría creada: " + nombre.trim() + ".");
    setNombre("");
    setCategorias(await obtenerCategorias());
  }

  return (
    <div className="col-12 col-lg-8">
      <h1 className="h3 mb-3">Categorías</h1>
      {mensaje && (
        <div className={"alert " + (esError ? "alert-danger" : "alert-success")} role="alert">
          {mensaje}
        </div>
      )}
      <form className="d-flex gap-2 mb-4" onSubmit={agregar} noValidate>
        <label htmlFor="nombreCategoria" className="visually-hidden">
          Nombre de la categoría
        </label>
        <input
          id="nombreCategoria"
          className="form-control"
          placeholder="Nombre de la nueva categoría"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
        <button type="submit" className="btn btn-primary text-nowrap">
          Agregar
        </button>
      </form>
      <table className="table table-striped align-middle">
        <thead>
          <tr>
            <th>Nombre</th>
            <th className="text-end">Servicios</th>
          </tr>
        </thead>
        <tbody>
          {categorias.map((categoria) => (
            <tr key={categoria.id}>
              <td>{categoria.nombre}</td>
              <td className="text-end">{servicios.filter((s) => nombreCategoria(s) === categoria.nombre).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small text-body-secondary">El microservicio de servicios solo permite crear categorías (no editarlas ni borrarlas).</p>
    </div>
  );
}

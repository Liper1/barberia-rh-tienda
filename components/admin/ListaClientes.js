"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerClientes } from "@/data/clientes";

export default function ListaClientes() {
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    async function cargarDatos() {
      setClientes(await obtenerClientes());
      setCargando(false);
    }
    cargarDatos();
  }, []);

  const texto = busqueda.trim().toLowerCase();
  const visibles = clientes.filter((c) =>
    texto === "" ? true : (c.nombres + " " + c.apellidos + " " + c.rut + " " + c.email).toLowerCase().includes(texto)
  );

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 mb-0">Clientes</h1>
        <input
          type="search"
          className="form-control w-auto"
          placeholder="Buscar por nombre, RUT o correo"
          aria-label="Buscar cliente"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>
      {cargando && <p>Cargando…</p>}
      {!cargando && visibles.length === 0 && <p>No hay clientes.</p>}
      {visibles.length > 0 && (
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>RUT</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th>Registro</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((cliente) => (
                <tr key={cliente.id}>
                  <td>
                    {cliente.nombres} {cliente.apellidos}
                  </td>
                  <td>{cliente.rut}</td>
                  <td>{cliente.email}</td>
                  <td>{cliente.telefono}</td>
                  <td>{cliente.fechaRegistro ? String(cliente.fechaRegistro).split("-").reverse().join("-") : "—"}</td>
                  <td>
                    <Link href={"/admin/clientes/" + cliente.id} className="btn btn-sm btn-outline-primary">
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

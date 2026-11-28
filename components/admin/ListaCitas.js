"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerSesion } from "@/data/sesion";
import {
  obtenerCitasSegunSesion,
  ordenarPorFecha,
  nombreEstado,
  nombreServicioDeCita,
  nombreBarberoDeCita,
  nombreClienteDeCita,
  formatearFechaHora,
  ESTADOS_CITA,
} from "@/data/citas";
import { InsigniaEstado } from "./Insignias";

export default function ListaCitas() {
  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState("");
  const [esBarbero, setEsBarbero] = useState(false);

  useEffect(() => {
    async function cargarDatos() {
      const sesion = obtenerSesion();
      setEsBarbero(sesion !== null && sesion.rol === "BARBERO" && Boolean(sesion.barberoId));
      setCitas(ordenarPorFecha(await obtenerCitasSegunSesion(sesion)));
      setCargando(false);
    }
    cargarDatos();
  }, []);

  const visibles = filtro === "" ? citas : citas.filter((c) => nombreEstado(c) === filtro);

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 mb-0">{esBarbero ? "Mis citas" : "Citas"}</h1>
        <select className="form-select w-auto" aria-label="Filtrar por estado" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="">Todos los estados</option>
          {ESTADOS_CITA.map((estado) => (
            <option key={estado} value={estado}>
              {estado}
            </option>
          ))}
        </select>
      </div>
      {cargando && <p>Cargando…</p>}
      {!cargando && visibles.length === 0 && <p>No hay citas.</p>}
      {visibles.length > 0 && (
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>N.º</th>
                <th>Fecha y hora</th>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Barbero</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((cita) => (
                <tr key={cita.id}>
                  <td>{cita.id}</td>
                  <td className="text-nowrap">{formatearFechaHora(cita.fechaHora)}</td>
                  <td>{nombreClienteDeCita(cita)}</td>
                  <td>{nombreServicioDeCita(cita)}</td>
                  <td>{nombreBarberoDeCita(cita)}</td>
                  <td>
                    <InsigniaEstado estado={nombreEstado(cita)} />
                  </td>
                  <td>
                    <Link href={"/admin/citas/" + cita.id} className="btn btn-sm btn-outline-primary">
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

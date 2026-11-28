"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerServicio, imagenDeServicio, nombreCategoria } from "@/data/servicios";
import { formatearPrecio } from "@/lib/validaciones";

export default function DetalleServicio({ id }) {
  const [servicio, setServicio] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      setServicio(await obtenerServicio(id));
      setCargando(false);
    }
    cargarDatos();
  }, [id]);

  if (cargando) {
    return <p>Cargando…</p>;
  }
  if (servicio === null) {
    return (
      <div>
        <p>No encontramos este servicio.</p>
        <Link href="/servicios">Ver todos los servicios</Link>
      </div>
    );
  }

  return (
    <div className="row g-4 align-items-start">
      <div className="col-12 col-md-6">
        <img src={imagenDeServicio(servicio.nombre)} alt={servicio.nombre} className="img-fluid w-100" width="800" height="600" />
      </div>
      <div className="col-12 col-md-6">
        <p className="text-body-secondary mb-1">{nombreCategoria(servicio)}</p>
        <h1 className="mb-3">{servicio.nombre}</h1>
        <p className="fs-3 fw-bold mb-1">{formatearPrecio(servicio.precio)}</p>
        <p className="text-body-secondary">Duración: {servicio.duracion} minutos</p>
        {servicio.descripcion && <p>{servicio.descripcion}</p>}
        {servicio.activo === false ? (
          <p className="alert alert-warning">Este servicio no se está ofreciendo por ahora.</p>
        ) : (
          <Link href={"/agendar?servicio=" + servicio.id} className="btn btn-primary btn-lg">
            Agendar
          </Link>
        )}
        <p className="mt-3">
          <Link href="/servicios">Volver a los servicios</Link>
        </p>
      </div>
    </div>
  );
}

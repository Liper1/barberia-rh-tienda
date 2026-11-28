"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerServiciosActivos } from "@/data/servicios";
import TarjetaServicio from "@/components/tienda/TarjetaServicio";

export default function Home() {
  const [servicios, setServicios] = useState([]);

  useEffect(() => {
    async function cargarDatos() {
      const lista = await obtenerServiciosActivos();
      setServicios(lista.slice(0, 4));
    }
    cargarDatos();
  }, []);

  return (
    <>
      <section className="portada" style={{ backgroundImage: "url(/img/banner1.jpg)" }}>
        <div className="container py-5">
          <div className="col-12 col-md-8 col-lg-6">
            <h1 className="mb-3">
              Tu hora, <span>a un clic</span>
            </h1>
            <p className="lead mb-4">Elige el servicio, el barbero y la hora que te acomode, y págala en línea.</p>
            <div className="d-flex flex-wrap gap-2">
              <Link href="/agendar" className="btn btn-primary btn-lg">
                Agendar hora
              </Link>
              <Link href="/servicios" className="btn btn-outline-light btn-lg">
                Ver servicios
              </Link>
            </div>
          </div>
        </div>
      </section>
      {servicios.length > 0 && (
        <section className="container py-5">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <h2 className="mb-0">Servicios</h2>
            <Link href="/servicios">Ver todos</Link>
          </div>
          <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3">
            {servicios.map((servicio) => (
              <div className="col" key={servicio.id}>
                <TarjetaServicio servicio={servicio} />
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="seccion-oscura">
        <div className="container py-5">
          <div className="row align-items-center g-4">
            <div className="col-12 col-md-6">
              <img src="/img/nosotros.jpg" alt="Interior de la Barbería R&H" className="img-fluid" width="800" height="600" />
            </div>
            <div className="col-12 col-md-6">
              <h2 className="mb-3">Elige con quién te atiendes</h2>
              <p>
                Cada barbero tiene su propio horario. Al agendar solo ves las horas que le quedan libres ese día, y la hora
                queda confirmada cuando el pago se aprueba.
              </p>
              <Link href="/barberos" className="btn btn-dorado">
                Conoce a los barberos
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

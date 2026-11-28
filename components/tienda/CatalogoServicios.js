"use client";
import { useEffect, useState } from "react";
import { obtenerServiciosActivos, agruparPorCategoria } from "@/data/servicios";
import TarjetaServicio from "./TarjetaServicio";

export default function CatalogoServicios() {
  const [servicios, setServicios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [categoria, setCategoria] = useState("");

  useEffect(() => {
    async function cargarDatos() {
      setServicios(await obtenerServiciosActivos());
      setCargando(false);
    }
    cargarDatos();
  }, []);

  if (cargando) {
    return <p>Cargando servicios…</p>;
  }
  if (servicios.length === 0) {
    return <p>No hay servicios disponibles por ahora.</p>;
  }

  const grupos = agruparPorCategoria(servicios);
  const visibles = categoria === "" ? grupos : grupos.filter((g) => g.nombre === categoria);

  return (
    <>
      <div className="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filtrar por categoría">
        <button type="button" className={"btn btn-sm " + (categoria === "" ? "btn-dark" : "btn-outline-dark")} onClick={() => setCategoria("")}>
          Todas
        </button>
        {grupos.map((grupo) => (
          <button
            key={grupo.nombre}
            type="button"
            className={"btn btn-sm " + (categoria === grupo.nombre ? "btn-dark" : "btn-outline-dark")}
            onClick={() => setCategoria(grupo.nombre)}
          >
            {grupo.nombre}
          </button>
        ))}
      </div>
      {visibles.map((grupo) => (
        <section key={grupo.nombre} className="mb-5">
          <h2 className="h3 mb-3">{grupo.nombre}</h2>
          <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3">
            {grupo.servicios.map((servicio) => (
              <div className="col" key={servicio.id}>
                <TarjetaServicio servicio={servicio} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

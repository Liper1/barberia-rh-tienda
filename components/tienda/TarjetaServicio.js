import Link from "next/link";
import { imagenDeServicio, nombreCategoria } from "@/data/servicios";
import { formatearPrecio } from "@/lib/validaciones";

export default function TarjetaServicio({ servicio }) {
  return (
    <div className="card h-100 tarjeta-producto">
      <Link href={"/servicios/" + servicio.id}>
        <img src={imagenDeServicio(servicio.nombre)} className="card-img-top" alt={servicio.nombre} width="400" height="300" />
      </Link>
      <div className="card-body d-flex flex-column">
        <small className="text-body-secondary">
          {nombreCategoria(servicio)} · {servicio.duracion} min
        </small>
        <h3 className="h6 card-title">
          <Link href={"/servicios/" + servicio.id} className="text-reset text-decoration-none">
            {servicio.nombre}
          </Link>
        </h3>
        <p className="mb-2 fw-bold fs-5">{formatearPrecio(servicio.precio)}</p>
        <div className="mt-auto">
          <Link href={"/agendar?servicio=" + servicio.id} className="btn btn-primary btn-sm">
            Agendar
          </Link>
        </div>
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerBarberosActivos, obtenerHorarios, nombreBarbero, textoDia, DIAS } from "@/data/barberos";

const FOTOS = ["/img/equipo1.jpg", "/img/equipo2.jpg", "/img/equipo3.jpg"];

export default function ListaBarberosPublica() {
  const [barberos, setBarberos] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      const lista = await obtenerBarberosActivos();
      const conHorarios = await Promise.all(
        lista.map(async (barbero) => ({ ...barbero, horarios: await obtenerHorarios(barbero.id) }))
      );
      setBarberos(conHorarios);
      setCargando(false);
    }
    cargarDatos();
  }, []);

  if (cargando) {
    return <p>Cargando barberos…</p>;
  }
  if (barberos.length === 0) {
    return <p>No hay barberos disponibles por ahora.</p>;
  }

  return (
    <div className="row g-4 g-lg-5">
      {barberos.map((barbero, i) => {
        const horarios = [...barbero.horarios].sort((a, b) => DIAS.indexOf(a.diaSemana) - DIAS.indexOf(b.diaSemana));
        return (
          <div className="col-12 col-md-6 col-lg-4" key={barbero.id}>
            <img src={FOTOS[i % FOTOS.length]} alt={"Barbero " + nombreBarbero(barbero)} className="img-fluid w-100 mb-3" width="600" height="600" />
            <h2 className="h4 mb-1">{nombreBarbero(barbero)}</h2>
            {barbero.especialidad && barbero.especialidad.nombre && (
              <p className="text-body-secondary mb-2">{barbero.especialidad.nombre}</p>
            )}
            <ul className="list-unstyled small mb-3">
              {horarios.map((h) => (
                <li key={h.id}>
                  {textoDia(h.diaSemana)}: {String(h.horaInicio).substring(0, 5)} a {String(h.horaFin).substring(0, 5)}
                </li>
              ))}
            </ul>
            <Link href={"/agendar?barbero=" + barbero.id} className="btn btn-outline-primary btn-sm">
              Agendar con {barbero.nombres}
            </Link>
          </div>
        );
      })}
    </div>
  );
}

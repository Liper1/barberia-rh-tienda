"use client";
import { useEffect, useState } from "react";
import { obtenerSesion } from "@/data/sesion";
import { puede } from "@/lib/permisos";
import SinPermiso from "./SinPermiso";

// Guardia de página: muestra el contenido solo si el rol tiene el permiso "accion"
// (ver lib/permisos.js). Todas estas acciones son solo del Administrador.
export default function SoloAdministrador({ accion, children }) {
  const [sesion, setSesion] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      setSesion(await obtenerSesion());
      setCargando(false);
    }
    cargarDatos();
  }, []);

  if (cargando) {
    return <p>Cargando…</p>;
  }
  if (!puede(sesion, accion)) {
    return <SinPermiso />;
  }
  return <>{children}</>;
}

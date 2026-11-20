"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerSesion } from "@/data/sesion";
import { puede } from "@/lib/permisos";
import MenuLateral from "./MenuLateral";
import SinPermiso from "./SinPermiso";

// Guardia de todo /admin: sin sesión manda al login; un Cliente ve "sin permiso".
// Es solo para la vista: el backend igual rechaza (401/403) lo que el rol no puede hacer.
export default function ProtegerPanel({ children }) {
  const [sesion, setSesion] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      const sesionLeida = await obtenerSesion();
      setSesion(sesionLeida);
      setCargando(false);
      if (sesionLeida === null) {
        window.location.href = "/login?volver=" + encodeURIComponent(window.location.pathname);
      }
    }
    cargarDatos();
  }, []);

  if (cargando || sesion === null) {
    return <p className="p-4">Cargando…</p>;
  }

  if (!puede(sesion, "verPanel")) {
    return (
      <div className="container py-5">
        <SinPermiso />
        <Link href="/" className="btn btn-outline-dark">
          Volver a la tienda
        </Link>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      <div className="row">
        <div className="col-lg-2 p-0 d-print-none panel-lateral">
          <MenuLateral sesion={sesion} />
        </div>
        <main className="col-lg-10 p-3 p-lg-4">{children}</main>
      </div>
    </div>
  );
}

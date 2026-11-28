"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerSesion, puedeEntrarAlPanel } from "@/data/sesion";
import { salir as cerrarSesionEnServidor } from "@/data/auth";
import { puede, inicioDelPanel } from "@/lib/permisos";
import { apiDisponible, URL_API } from "@/data/api";

export default function BarraNavegacion() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [sesion, setSesion] = useState(null);
  const [sinApi, setSinApi] = useState(false);

  useEffect(() => {
    async function cargarDatos() {
      setSesion(obtenerSesion());
      setSinApi(!(await apiDisponible()));
    }
    cargarDatos();

    async function leerSesion() {
      setSesion(obtenerSesion());
    }
    window.addEventListener("cambio-sesion", leerSesion);
    return () => {
      window.removeEventListener("cambio-sesion", leerSesion);
    };
  }, []);

  function cerrarMenu() {
    setMenuAbierto(false);
  }

  async function salir() {
    await cerrarSesionEnServidor();
    window.location.href = "/";
  }

  return (
    <>
      {sinApi && (
        <div className="alert alert-danger rounded-0 mb-0 text-center" role="alert">
          No se pudo conectar con el gateway ({URL_API}). Revisa que estén corriendo el gateway y los microservicios.
        </div>
      )}
      <nav className="navbar navbar-expand-lg barra-tienda sticky-top" data-bs-theme="dark">
        <div className="container-fluid px-3 px-xl-4">
          <Link href="/" className="navbar-brand logo-marca" onClick={cerrarMenu}>
            Barbería <span>R&amp;H</span>
          </Link>
          <button
            className="navbar-toggler"
            type="button"
            aria-label="Abrir menú"
            aria-expanded={menuAbierto}
            onClick={() => setMenuAbierto(!menuAbierto)}
          >
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className={"collapse navbar-collapse" + (menuAbierto ? " show" : "")}>
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              <li className="nav-item">
                <Link href="/" className="nav-link" onClick={cerrarMenu}>Inicio</Link>
              </li>
              <li className="nav-item">
                <Link href="/servicios" className="nav-link" onClick={cerrarMenu}>Servicios</Link>
              </li>
              <li className="nav-item">
                <Link href="/barberos" className="nav-link" onClick={cerrarMenu}>Barberos</Link>
              </li>
              <li className="nav-item">
                <Link href="/nosotros" className="nav-link" onClick={cerrarMenu}>Nosotros</Link>
              </li>
              <li className="nav-item">
                <Link href="/contacto" className="nav-link" onClick={cerrarMenu}>Contacto</Link>
              </li>
              {puede(sesion, "verMisHoras") && (
                <li className="nav-item">
                  <Link href="/mis-horas" className="nav-link" onClick={cerrarMenu}>Mis horas</Link>
                </li>
              )}
            </ul>
            <div className="d-flex flex-wrap flex-lg-nowrap gap-2 align-items-center">
              {(sesion === null || puede(sesion, "agendar")) && (
                <Link href="/agendar" className="btn btn-sm btn-dorado" onClick={cerrarMenu}>
                  Agendar hora
                </Link>
              )}
              {sesion === null ? (
                <>
                  <Link href="/login" className="btn btn-sm btn-outline-light" onClick={cerrarMenu}>
                    Iniciar sesión
                  </Link>
                  <Link href="/registro" className="btn btn-sm btn-primary" onClick={cerrarMenu}>
                    Crear cuenta
                  </Link>
                </>
              ) : (
                <>
                  {puedeEntrarAlPanel(sesion) && (
                    <Link href={inicioDelPanel(sesion)} className="btn btn-sm btn-outline-light">
                      Panel
                    </Link>
                  )}
                  <span className="text-light small">Hola, {sesion.nombre}</span>
                  <button type="button" className="btn btn-sm btn-outline-light" onClick={salir}>
                    Salir
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}

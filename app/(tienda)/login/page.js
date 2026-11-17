"use client";
import Link from "next/link";
import { iniciarSesion, rutaDeVuelta } from "@/data/auth";
import { puedeEntrarAlPanel } from "@/data/sesion";
import { inicioDelPanel } from "@/lib/permisos";
import FormularioLogin from "@/components/tienda/FormularioLogin";

export default function Login() {
  async function entrar(correo, clave) {
    const resultado = await iniciarSesion(correo, clave);
    if (!resultado.ok) {
      return resultado.mensaje;
    }
    // Si venía del checkout (/login?volver=/checkout), vuelve ahí
    const volver = rutaDeVuelta(new URLSearchParams(window.location.search).get("volver"));
    const usuario = resultado.datos.usuario;
    if (volver !== null) {
      window.location.href = volver;
    } else {
      window.location.href = puedeEntrarAlPanel(usuario) ? inicioDelPanel(usuario) : "/";
    }
    return "";
  }

  return (
    <div className="container py-5">
      <div className="col-12 col-md-8 col-lg-5 mx-auto">
        <h1 className="mb-4">Iniciar sesión</h1>
        <FormularioLogin onEntrar={entrar} />
        <p className="mt-3">
          ¿No tienes cuenta? <Link href="/registro">Regístrate</Link>
        </p>
        <div className="alert alert-secondary small mt-4">
          <p className="fw-bold mb-1">Cuentas de prueba</p>
          <p className="mb-0">admin@duoc.cl / admin123</p>
          <p className="mb-0">vendedor@duoc.cl / vende123</p>
          <p className="mb-0">cliente@gmail.com / cliente1</p>
        </div>
      </div>
    </div>
  );
}

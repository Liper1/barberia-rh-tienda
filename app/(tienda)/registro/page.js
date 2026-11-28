"use client";
import Link from "next/link";
import { limpiarRun } from "@/lib/validaciones";
import { registrarCliente, iniciarSesion, rutaDeVuelta } from "@/data/auth";
import FormularioRegistro from "@/components/tienda/FormularioRegistro";

function rutConGuion(rut) {
  const limpio = limpiarRun(rut);
  return limpio.slice(0, -1) + "-" + limpio.slice(-1);
}

export default function Registro() {
  async function registrar(datos) {
    const resultado = await registrarCliente({ ...datos, rut: rutConGuion(datos.rut) });
    if (!resultado.ok) {
      return resultado;
    }
    const login = await iniciarSesion(datos.correo, datos.clave);
    if (!login.ok) {
      return login;
    }
    const volver = rutaDeVuelta(new URLSearchParams(window.location.search).get("volver"));
    window.location.href = volver !== null ? volver : "/mis-horas";
    return null;
  }

  return (
    <div className="container py-5">
      <div className="col-12 col-lg-7 mx-auto">
        <h1 className="mb-4">Crear cuenta</h1>
        <FormularioRegistro onRegistrar={registrar} />
        <p className="mt-3">
          ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
        </p>
      </div>
    </div>
  );
}

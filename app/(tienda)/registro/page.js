"use client";
import Link from "next/link";
import { limpiarRun } from "@/lib/validaciones";
import { registrarCliente, iniciarSesion, rutaDeVuelta } from "@/data/auth";
import FormularioRegistro from "@/components/tienda/FormularioRegistro";

export default function Registro() {
  // Devuelve null si todo resultó, o el error del backend para mostrarlo en el formulario
  async function registrar(datos) {
    // El backend revisa que el correo y el RUN no estén repetidos (responde 409 con el mensaje)
    const resultado = await registrarCliente({
      run: limpiarRun(datos.run),
      nombre: datos.nombre,
      apellidos: datos.apellidos,
      correo: datos.correo.trim().toLowerCase(),
      clave: datos.clave,
      fechaNacimiento: datos.fechaNacimiento === "" ? null : datos.fechaNacimiento,
      region: datos.region,
      comuna: datos.comuna,
      direccion: datos.direccion,
    });
    if (!resultado.ok) {
      return resultado;
    }
    const login = await iniciarSesion(datos.correo, datos.clave);
    if (!login.ok) {
      return login;
    }
    const volver = rutaDeVuelta(new URLSearchParams(window.location.search).get("volver"));
    window.location.href = volver !== null ? volver : "/";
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

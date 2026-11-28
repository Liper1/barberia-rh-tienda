"use client";
import { useState } from "react";
import { validarRegistro } from "@/lib/validaciones";
import { textoDelError, erroresPorCampo } from "@/data/api";
import Campo from "./Campo";
import Boton from "./Boton";
import MensajeError from "./MensajeError";

export default function FormularioRegistro({ onRegistrar }) {
  const [datos, setDatos] = useState({
    rut: "",
    nombres: "",
    apellidos: "",
    telefono: "",
    correo: "",
    clave: "",
    confirmarClave: "",
  });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);

  function cambiarCampo(nombre, valor) {
    setDatos({ ...datos, [nombre]: valor });
  }

  async function enviar(e) {
    e.preventDefault();
    const nuevosErrores = validarRegistro(datos);
    setErrores(nuevosErrores);
    setMensaje("");
    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }
    setEnviando(true);
    const error = await onRegistrar(datos);
    setEnviando(false);
    if (error) {
      setMensaje(textoDelError(error));
      setErrores(erroresPorCampo(error));
    }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <MensajeError mensaje={mensaje} />
      <Campo etiqueta="RUT" nombre="rut" valor={datos.rut} onChange={cambiarCampo} error={errores.rut} placeholder="Ej: 12345678-5" />
      <div className="row">
        <div className="col-12 col-md-6">
          <Campo etiqueta="Nombres" nombre="nombres" valor={datos.nombres} onChange={cambiarCampo} error={errores.nombres} />
        </div>
        <div className="col-12 col-md-6">
          <Campo etiqueta="Apellidos" nombre="apellidos" valor={datos.apellidos} onChange={cambiarCampo} error={errores.apellidos} />
        </div>
      </div>
      <div className="row">
        <div className="col-12 col-md-6">
          <Campo etiqueta="Teléfono" nombre="telefono" tipo="tel" valor={datos.telefono} onChange={cambiarCampo} error={errores.telefono} placeholder="+56912345678" />
        </div>
        <div className="col-12 col-md-6">
          <Campo etiqueta="Correo" nombre="correo" tipo="email" valor={datos.correo} onChange={cambiarCampo} error={errores.correo} />
        </div>
      </div>
      <div className="row">
        <div className="col-12 col-md-6">
          <Campo etiqueta="Contraseña" nombre="clave" tipo="password" valor={datos.clave} onChange={cambiarCampo} error={errores.clave} />
        </div>
        <div className="col-12 col-md-6">
          <Campo etiqueta="Repetir contraseña" nombre="confirmarClave" tipo="password" valor={datos.confirmarClave} onChange={cambiarCampo} error={errores.confirmarClave} />
        </div>
      </div>
      <Boton etiqueta={enviando ? "Creando cuenta…" : "Crear cuenta"} tipo="submit" deshabilitado={enviando} />
    </form>
  );
}

"use client";
import { crearUsuario } from "@/data/usuarios";
import FormularioUsuario from "./FormularioUsuario";

export default function NuevoUsuario() {
  // Devuelve el error del backend para mostrarlo en el formulario, o vuelve a la lista
  async function guardar(datos) {
    const resultado = await crearUsuario(datos);
    if (!resultado.ok) {
      return resultado;
    }
    window.location.href = "/admin/usuarios?aviso=usuario-creado";
    return null;
  }

  return (
    <div>
      <h1 className="h3 mb-3">Nuevo usuario</h1>
      <FormularioUsuario usuarioInicial={null} onGuardar={guardar} permitirCambiarTipo={true} />
    </div>
  );
}

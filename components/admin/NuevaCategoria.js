"use client";
import { crearCategoria } from "@/data/categorias";
import FormularioCategoria from "./FormularioCategoria";

export default function NuevaCategoria() {
  // Devuelve el error del backend para mostrarlo en el formulario, o vuelve a la lista
  async function guardar(datos) {
    const resultado = await crearCategoria(datos);
    if (!resultado.ok) {
      return resultado;
    }
    window.location.href = "/admin/categorias?aviso=categoria-creada";
    return null;
  }

  return (
    <div>
      <h1 className="h3 mb-3">Nueva categoría</h1>
      <FormularioCategoria categoriaInicial={null} onGuardar={guardar} />
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import { crearProducto } from "@/data/productos";
import { obtenerCategorias } from "@/data/categorias";
import FormularioProducto from "./FormularioProducto";

export default function NuevoProducto() {
  const [categorias, setCategorias] = useState(null);

  useEffect(() => {
    async function cargarDatos() {
      setCategorias(await obtenerCategorias());
    }
    cargarDatos();
  }, []);

  if (categorias === null) {
    return <p>Cargando…</p>;
  }
  if (categorias.length === 0) {
    return <p>Primero debes crear una categoría.</p>;
  }

  // Devuelve el error del backend para mostrarlo en el formulario, o vuelve a la lista
  async function guardar(datos) {
    const resultado = await crearProducto(datos);
    if (!resultado.ok) {
      return resultado;
    }
    window.location.href = "/admin/productos?aviso=producto-creado";
    return null;
  }

  return (
    <div>
      <h1 className="h3 mb-3">Agregar servicio</h1>
      <FormularioProducto productoInicial={null} categorias={categorias} onGuardar={guardar} />
    </div>
  );
}

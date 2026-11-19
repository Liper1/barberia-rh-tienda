"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerProductoPorId, actualizarProducto } from "@/data/productos";
import { obtenerCategorias } from "@/data/categorias";
import FormularioProducto from "./FormularioProducto";

export default function EditarProducto({ id }) {
  const [producto, setProducto] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    async function cargarDatos() {
      setProducto(await obtenerProductoPorId(id));
      setCategorias(await obtenerCategorias());
      setCargado(true);
    }
    cargarDatos();
  }, [id]);

  if (!cargado) {
    return <p>Cargando…</p>;
  }
  if (producto === null) {
    return (
      <div>
        <h1 className="h3">Servicio no encontrado</h1>
        <Link href="/admin/productos">Volver a servicios</Link>
      </div>
    );
  }

  // Devuelve el error del backend para mostrarlo en el formulario, o vuelve a la lista
  async function guardar(datos) {
    const resultado = await actualizarProducto(producto.id, datos);
    if (!resultado.ok) {
      return resultado;
    }
    window.location.href = "/admin/productos?aviso=producto-editado";
    return null;
  }

  return (
    <div>
      <h1 className="h3 mb-3">Editar</h1>
      <FormularioProducto productoInicial={producto} categorias={categorias} onGuardar={guardar} />
    </div>
  );
}

import NuevoProducto from "@/components/admin/NuevoProducto";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Agregar servicio | Panel R&H" };

export const instant = false;

export default function PaginaNuevoProducto() {
  return (
    <SoloAdministrador accion="editarProductos">
      <NuevoProducto />
    </SoloAdministrador>
  );
}

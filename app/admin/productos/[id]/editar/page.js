import EditarProducto from "@/components/admin/EditarProducto";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Editar servicio | Panel R&H" };

export const instant = false;

export default async function PaginaEditarProducto({ params }) {
  const { id } = await params;
  return (
    <SoloAdministrador accion="editarProductos">
      <EditarProducto id={id} />
    </SoloAdministrador>
  );
}

import DetalleServicioAdmin from "@/components/admin/DetalleServicioAdmin";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Servicio | Panel R&H" };

export const instant = false;

export default async function PaginaDetalleServicioAdmin({ params }) {
  const { id } = await params;
  return (
    <SoloAdministrador accion="verServicios">
      <DetalleServicioAdmin id={id} />
    </SoloAdministrador>
  );
}

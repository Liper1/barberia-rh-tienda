import DetalleCita from "@/components/admin/DetalleCita";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Cita | Panel R&H" };

export const instant = false;

export default async function PaginaDetalleCita({ params }) {
  const { id } = await params;
  return (
    <SoloAdministrador accion="verCitas">
      <DetalleCita id={id} />
    </SoloAdministrador>
  );
}

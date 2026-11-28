import DetallePago from "@/components/admin/DetallePago";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Pago | Panel R&H" };

export const instant = false;

export default async function PaginaDetallePago({ params }) {
  const { id } = await params;
  return (
    <SoloAdministrador accion="verPagos">
      <DetallePago id={id} />
    </SoloAdministrador>
  );
}

import DetalleCliente from "@/components/admin/DetalleCliente";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Cliente | Panel R&H" };

export const instant = false;

export default async function PaginaDetalleCliente({ params }) {
  const { id } = await params;
  return (
    <SoloAdministrador accion="verClientes">
      <DetalleCliente id={id} />
    </SoloAdministrador>
  );
}

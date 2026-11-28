import ListaPagos from "@/components/admin/ListaPagos";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Pagos | Panel R&H" };

export const instant = false;

export default function PaginaListaPagos() {
  return (
    <SoloAdministrador accion="verPagos">
      <ListaPagos />
    </SoloAdministrador>
  );
}

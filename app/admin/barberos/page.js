import ListaBarberosAdmin from "@/components/admin/ListaBarberosAdmin";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Barberos | Panel R&H" };

export const instant = false;

export default function PaginaListaBarberosAdmin() {
  return (
    <SoloAdministrador accion="gestionarBarberos">
      <ListaBarberosAdmin />
    </SoloAdministrador>
  );
}

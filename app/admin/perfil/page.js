import PerfilAdmin from "@/components/admin/PerfilAdmin";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Perfil | Panel R&H" };

export const instant = false;

export default function PaginaPerfil() {
  return (
    <SoloAdministrador accion="verPerfil">
      <PerfilAdmin />
    </SoloAdministrador>
  );
}

import GestionCategorias from "@/components/admin/GestionCategorias";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Categorías | Panel R&H" };

export const instant = false;

export default function PaginaGestionCategorias() {
  return (
    <SoloAdministrador accion="gestionarCategorias">
      <GestionCategorias />
    </SoloAdministrador>
  );
}

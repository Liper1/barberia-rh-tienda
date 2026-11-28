import ListaCitas from "@/components/admin/ListaCitas";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Citas | Panel R&H" };

export const instant = false;

export default function PaginaListaCitas() {
  return (
    <SoloAdministrador accion="verCitas">
      <ListaCitas />
    </SoloAdministrador>
  );
}

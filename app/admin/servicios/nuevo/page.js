import FormularioServicio from "@/components/admin/FormularioServicio";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Nuevo servicio | Panel R&H" };

export const instant = false;

export default function PaginaFormularioServicio() {
  return (
    <SoloAdministrador accion="editarServicios">
      <FormularioServicio />
    </SoloAdministrador>
  );
}

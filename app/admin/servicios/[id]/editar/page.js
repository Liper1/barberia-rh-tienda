import FormularioServicio from "@/components/admin/FormularioServicio";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Editar servicio | Panel R&H" };

export const instant = false;

export default async function PaginaFormularioServicio({ params }) {
  const { id } = await params;
  return (
    <SoloAdministrador accion="editarServicios">
      <FormularioServicio id={id} />
    </SoloAdministrador>
  );
}

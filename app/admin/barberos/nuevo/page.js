import FormularioBarbero from "@/components/admin/FormularioBarbero";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Nuevo barbero | Panel R&H" };

export const instant = false;

export default function PaginaFormularioBarbero() {
  return (
    <SoloAdministrador accion="gestionarBarberos">
      <FormularioBarbero />
    </SoloAdministrador>
  );
}

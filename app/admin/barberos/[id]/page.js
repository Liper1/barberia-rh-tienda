import FormularioBarbero from "@/components/admin/FormularioBarbero";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Barbero | Panel R&H" };

export const instant = false;

export default async function PaginaFormularioBarbero({ params, searchParams }) {
  const { id } = await params;
  const { aviso } = await searchParams;
  return (
    <SoloAdministrador accion="gestionarBarberos">
      <FormularioBarbero id={id} aviso={aviso} />
    </SoloAdministrador>
  );
}

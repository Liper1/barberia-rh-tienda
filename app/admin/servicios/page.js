import ListaServiciosAdmin from "@/components/admin/ListaServiciosAdmin";
import SoloAdministrador from "@/components/admin/SoloAdministrador";
import AvisoPanel from "@/components/admin/AvisoPanel";

export const metadata = { title: "Servicios | Panel R&H" };

export const instant = false;

export default async function PaginaListaServiciosAdmin({ searchParams }) {
  const { aviso } = await searchParams;
  return (
    <SoloAdministrador accion="verServicios">
      <>
        <AvisoPanel aviso={aviso} />
        <ListaServiciosAdmin />
      </>
    </SoloAdministrador>
  );
}

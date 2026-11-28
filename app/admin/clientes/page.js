import ListaClientes from "@/components/admin/ListaClientes";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Clientes | Panel R&H" };

export const instant = false;

export default function PaginaListaClientes() {
  return (
    <SoloAdministrador accion="verClientes">
      <ListaClientes />
    </SoloAdministrador>
  );
}

import ProductosCriticos from "@/components/admin/ProductosCriticos";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Cupos críticos | Panel R&H" };

export const instant = false;

export default function PaginaProductosCriticos() {
  return (
    <SoloAdministrador accion="verCriticos">
      <ProductosCriticos />
    </SoloAdministrador>
  );
}

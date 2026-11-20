import ReporteProductos from "@/components/admin/ReporteProductos";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Reporte de servicios | Panel R&H" };

export const instant = false;

export default function PaginaReporteProductos() {
  return (
    <SoloAdministrador accion="verReportes">
      <ReporteProductos />
    </SoloAdministrador>
  );
}

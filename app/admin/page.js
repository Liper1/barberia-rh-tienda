import Dashboard from "@/components/admin/Dashboard";
import SoloAdministrador from "@/components/admin/SoloAdministrador";

export const metadata = { title: "Dashboard | Panel R&H" };

export const instant = false;

export default function PaginaDashboard() {
  return (
    <SoloAdministrador accion="verDashboard">
      <Dashboard />
    </SoloAdministrador>
  );
}

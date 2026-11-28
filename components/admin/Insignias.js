import { NOMBRE_ROL } from "@/lib/permisos";

const COLORES = {
  Pendiente: "warning",
  Confirmada: "success",
  Completada: "primary",
  Cancelada: "secondary",
  Pagado: "success",
  Rechazado: "danger",
  Reembolsado: "info",
};

export function InsigniaEstado({ estado }) {
  if (!estado) {
    return null;
  }
  return <span className={"badge text-bg-" + (COLORES[estado] || "secondary")}>{estado}</span>;
}

export function InsigniaRol({ rol }) {
  let color = "secondary";
  if (rol === "ADMIN") color = "dark";
  if (rol === "BARBERO") color = "warning";
  return <span className={"badge text-bg-" + color}>{NOMBRE_ROL[rol] || rol}</span>;
}

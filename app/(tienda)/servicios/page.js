import CatalogoServicios from "@/components/tienda/CatalogoServicios";

export const metadata = { title: "Servicios | Barbería R&H" };

export default function PaginaServicios() {
  return (
    <div className="container py-5">
      <h1 className="mb-4">Servicios</h1>
      <CatalogoServicios />
    </div>
  );
}

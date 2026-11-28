import DetalleServicio from "@/components/tienda/DetalleServicio";

export const instant = false;

export default async function PaginaDetalleServicio({ params }) {
  const { id } = await params;
  return (
    <div className="container py-5">
      <DetalleServicio id={id} />
    </div>
  );
}

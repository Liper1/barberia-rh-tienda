import PagarCita from "@/components/tienda/PagarCita";

export const metadata = { title: "Pagar hora | Barbería R&H" };

export const instant = false;

export default async function PaginaPagar({ params }) {
  const { id } = await params;
  return (
    <div className="container py-5">
      <h1 className="mb-4">Pagar hora</h1>
      <PagarCita id={id} />
    </div>
  );
}

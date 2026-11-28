import Agendar from "@/components/tienda/Agendar";

export const metadata = { title: "Agendar hora | Barbería R&H" };

export default function PaginaAgendar() {
  return (
    <div className="container py-5">
      <h1 className="mb-4">Agendar hora</h1>
      <Agendar />
    </div>
  );
}

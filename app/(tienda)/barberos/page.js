import ListaBarberosPublica from "@/components/tienda/ListaBarberosPublica";

export const metadata = { title: "Barberos | Barbería R&H" };

export default function PaginaBarberos() {
  return (
    <div className="container py-5">
      <h1 className="mb-4">Nuestros barberos</h1>
      <ListaBarberosPublica />
    </div>
  );
}

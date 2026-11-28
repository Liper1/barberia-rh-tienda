import Link from "next/link";
import MisHoras from "@/components/tienda/MisHoras";

export const metadata = { title: "Mis horas | Barbería R&H" };

export default function PaginaMisHoras() {
  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <h1 className="mb-0">Mis horas</h1>
        <Link href="/agendar" className="btn btn-dorado">
          Agendar otra hora
        </Link>
      </div>
      <MisHoras />
    </div>
  );
}

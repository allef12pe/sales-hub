import { redirect } from "next/navigation";

/**
 * Página raiz — redireciona para /leads.
 * Quando o Dia 4 (auth) for implementado, este redirect passará
 * pela verificação de sessão antes de decidir para onde ir.
 */
export default function HomePage() {
  redirect("/leads");
}

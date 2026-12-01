import { Link } from "react-router-dom";
import { Marca } from "@/components/Marca";
import { Button } from "@/components/ui/button";

/** Login chega na fase 2 (Supabase, PKCE). Por enquanto o A4 funciona no modo local. */
export default function EntrarPage() {
  return (
    <div className="flex h-full items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4 rounded-lg border bg-card p-6">
        <Marca />
        <h1 className="text-lg font-semibold">Entrar</h1>
        <p className="text-sm text-muted-foreground">
          O login com e-mail ou Google ainda não está disponível. Por enquanto, suas provas ficam salvas neste navegador.
        </p>
        <Button asChild className="w-full">
          <Link to="/">Continuar no modo local</Link>
        </Button>
      </div>
    </div>
  );
}

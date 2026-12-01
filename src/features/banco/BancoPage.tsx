import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Marca } from "@/components/Marca";
import { Button } from "@/components/ui/button";
import { PainelBanco } from "./PainelBanco";

export default function BancoPage() {
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-12 items-center gap-3 border-b bg-card px-4">
        <Marca />
        <Button asChild variant="ghost" size="sm">
          <Link to="/">
            <ArrowLeft /> Provas
          </Link>
        </Button>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 py-6">
        <div className="h-full rounded-lg border bg-card">
          <PainelBanco />
        </div>
      </main>
    </div>
  );
}

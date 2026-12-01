import { Navigate, Route, Routes } from "react-router-dom";
import EntrarPage from "./features/auth/EntrarPage";
import ListaProvasPage from "./features/provas/ListaProvasPage";
import EditorPage from "./features/editor/EditorPage";
import ImprimirPage from "./features/impressao/ImprimirPage";
import BancoPage from "./features/banco/BancoPage";

export default function App() {
  return (
    <Routes>
      <Route path="/entrar" element={<EntrarPage />} />
      <Route path="/" element={<ListaProvasPage />} />
      <Route path="/prova/:id" element={<EditorPage />} />
      <Route path="/prova/:id/imprimir" element={<ImprimirPage />} />
      <Route path="/banco" element={<BancoPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

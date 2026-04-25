import { Outlet } from "react-router-dom";

export default function Configuracoes() {
  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto w-full h-full flex flex-col min-h-0">
      <Outlet />
    </div>
  );
}

import { Outlet } from "react-router-dom";
import { AppSidebar } from "@/components/AppSidebar";

const AppLayout = () => {
  return (
    <div className="min-h-screen flex w-full">
      <AppSidebar />
      <main className="flex-1 p-6 pt-14 md:pt-6 flex flex-col min-h-0 h-screen">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;

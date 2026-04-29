import { Outlet } from "react-router-dom";
import { AppSidebar } from "@/components/AppSidebar";

const AppLayout = () => {
  return (
    <div className="h-screen flex w-full overflow-hidden">
      <AppSidebar />
      <main className="flex-1 min-w-0 p-6 pt-14 md:pt-6 flex flex-col min-h-0 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;

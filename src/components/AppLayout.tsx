import { Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";

const AppLayout = () => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <main className="flex-1 p-6 pt-14 md:pt-6 overflow-auto">
          <SidebarTrigger className="fixed top-3 left-3 z-50 md:hidden h-9 w-9 rounded-md bg-background/80 backdrop-blur-sm border border-border shadow-sm" />
          <Outlet />
        </main>
      </div>
    </SidebarProvider>
  );
};

export default AppLayout;

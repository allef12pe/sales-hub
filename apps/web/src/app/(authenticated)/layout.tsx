import { AppSidebar } from "@/widgets/app-sidebar";

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen flex w-full overflow-hidden">
      <AppSidebar />
      <main className="flex-1 min-w-0 p-6 pt-14 md:pt-6 flex flex-col min-h-0 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}

import { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ComercialFilters from "@/components/comercial/ComercialFilters";

interface ComercialPageLayoutProps {
  title: string;
  dashboardContent: ReactNode;
  analyticsContent: ReactNode;
  comparacaoContent: ReactNode;
}

const ComercialPageLayout = ({
  title,
  dashboardContent,
  analyticsContent,
  comparacaoContent,
}: ComercialPageLayoutProps) => {
  return (
    <div className="space-y-6">
      <Tabs defaultValue="dashboards" className="space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-0">
          <h1 className="text-lg font-semibold text-foreground tracking-tight pb-3">
            {title}
          </h1>
          <TabsList className="bg-transparent h-auto p-0 gap-6">
            {[
              { value: "dashboards", label: "Dashboards" },
              { value: "analytics", label: "Analytics" },
              { value: "comparacao", label: "Comparação" },
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="bg-transparent px-0 pb-3 rounded-none shadow-none text-sm text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="dashboards" className="space-y-6">
          <ComercialFilters />
          {dashboardContent}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <ComercialFilters />
          {analyticsContent}
        </TabsContent>

        <TabsContent value="comparacao">
          {comparacaoContent}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ComercialPageLayout;

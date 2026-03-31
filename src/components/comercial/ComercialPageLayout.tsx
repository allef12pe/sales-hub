import { ReactNode, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ComercialPageLayoutProps {
  title: string;
  dashboardContent: ReactNode;
  analyticsContent: ReactNode;
  comparacaoContent: ReactNode;
  filtersContent?: ReactNode;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

const ComercialPageLayout = ({
  title,
  dashboardContent,
  analyticsContent,
  comparacaoContent,
  filtersContent,
  activeTab: controlledTab,
  onTabChange,
}: ComercialPageLayoutProps) => {
  const [internalTab, setInternalTab] = useState("metricas");
  const tab = controlledTab ?? internalTab;
  const setTab = onTabChange ?? setInternalTab;

  return (
    <div className="space-y-6">
      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-0">
          <h1 className="text-lg font-semibold text-foreground tracking-tight pb-3">
            {title}
          </h1>
          <TabsList className="bg-transparent h-auto p-0 gap-2 md:gap-6">
            {[
              { value: "metricas", label: "Métricas" },
              { value: "analytics", label: "Analytics" },
              { value: "comparacao", label: "Comparação" },
            ].map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="bg-transparent px-0 pb-3 rounded-none shadow-none text-sm text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {filtersContent && tab !== "comparacao" && (
          <div>{filtersContent}</div>
        )}

        <TabsContent value="metricas" className="space-y-6">
          {dashboardContent}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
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

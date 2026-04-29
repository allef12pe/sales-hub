/**
 * Loading state para o layout autenticado.
 * Exibido pelo Next.js App Router via Suspense enquanto
 * a nova rota carrega (chunk JS + primeiro fetch).
 */
export default function AuthenticatedLoading() {
  return (
    <div className="flex-1 min-w-0 p-6 pt-14 md:pt-6 space-y-6 animate-pulse">
      {/* Header da página */}
      <div className="space-y-2">
        <div className="h-6 w-48 bg-muted rounded-md" />
        <div className="h-4 w-72 bg-muted/60 rounded-md" />
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="bg-card rounded-xl p-4 space-y-2 border border-border">
            <div className="h-3 w-20 bg-muted rounded" />
            <div className="h-7 w-14 bg-muted rounded" />
          </div>
        ))}
      </div>

      {/* Gráfico placeholder */}
      <div className="bg-card rounded-xl border border-border h-64" />

      {/* Tabela placeholder */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="h-10 bg-muted/40 border-b border-border" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-12 border-b border-border last:border-0"
            style={{ opacity: 1 - i * 0.12 }}
          />
        ))}
      </div>
    </div>
  );
}

"use client";

import type { PreVendasWeekly, CloserWeekly } from "@sales-hub/contracts";

// ─── Shared helpers ───────────────────────────────────────────────────────────

function fmt(n: number): string {
  return n.toLocaleString("pt-BR");
}

function fmtR$(v: string): string {
  return `R$ ${parseFloat(v).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function pct(num: number, den: number): string {
  if (den === 0) return "—";
  return `${Math.round((num / den) * 1000) / 10}%`;
}

const thCls = "px-3 py-2 text-xs font-semibold text-muted-foreground text-right whitespace-nowrap";
const tdCls = "px-3 py-2 text-sm text-right tabular-nums";
const tdClsDay = "px-3 py-2 text-sm font-medium text-left";
const footCls = "px-3 py-2 text-sm font-semibold text-right tabular-nums bg-muted/50";
const footDayCls = "px-3 py-2 text-sm font-semibold text-left bg-muted/50";

// ─── PreVendas Weekly Table ───────────────────────────────────────────────────

export function WeeklyPreVendasTable({ data }: { data: PreVendasWeekly }) {
  return (
    <div className="rounded-lg border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/30 border-b">
          <tr>
            <th className={`${thCls} text-left`}>Dia</th>
            <th className={thCls}>RA</th>
            <th className={thCls}>RR</th>
            <th className={thCls}>No-Show</th>
            <th className={thCls}>Taxa RR</th>
            <th className={thCls}>Taxa NS</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {data.days.map((day) => (
            <tr key={day.date} className="hover:bg-muted/20">
              <td className={tdClsDay}>
                <span className="font-medium">{day.dayName}</span>
                <span className="ml-1.5 text-xs text-muted-foreground">
                  {day.date.slice(8)}
                </span>
              </td>
              <td className={tdCls}>{fmt(day.ra)}</td>
              <td className={tdCls}>{fmt(day.rr)}</td>
              <td className={tdCls}>{fmt(day.noshow)}</td>
              <td className={tdCls}>{pct(day.rr, day.ra)}</td>
              <td className={tdCls}>{pct(day.noshow, day.ra)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t">
          <tr>
            <td className={footDayCls}>Total</td>
            <td className={footCls}>{fmt(data.totals.ra)}</td>
            <td className={footCls}>{fmt(data.totals.rr)}</td>
            <td className={footCls}>{fmt(data.totals.noshow)}</td>
            <td className={footCls}>{pct(data.totals.rr, data.totals.ra)}</td>
            <td className={footCls}>{pct(data.totals.noshow, data.totals.ra)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

// ─── Closer Weekly Table ──────────────────────────────────────────────────────

export function WeeklyCloserTable({ data }: { data: CloserWeekly }) {
  return (
    <div className="rounded-lg border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/30 border-b">
          <tr>
            <th className={`${thCls} text-left`}>Dia</th>
            <th className={thCls}>RR</th>
            <th className={thCls}>Won</th>
            <th className={thCls}>Valor</th>
            <th className={thCls}>Taxa Won</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {data.days.map((day) => (
            <tr key={day.date} className="hover:bg-muted/20">
              <td className={tdClsDay}>
                <span className="font-medium">{day.dayName}</span>
                <span className="ml-1.5 text-xs text-muted-foreground">
                  {day.date.slice(8)}
                </span>
              </td>
              <td className={tdCls}>{fmt(day.rr)}</td>
              <td className={tdCls}>{fmt(day.won)}</td>
              <td className={tdCls}>{fmtR$(day.valorTotal)}</td>
              <td className={tdCls}>{pct(day.won, day.rr)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t">
          <tr>
            <td className={footDayCls}>Total</td>
            <td className={footCls}>{fmt(data.totals.rr)}</td>
            <td className={footCls}>{fmt(data.totals.won)}</td>
            <td className={footCls}>{fmtR$(data.totals.valorTotal)}</td>
            <td className={footCls}>{pct(data.totals.won, data.totals.rr)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

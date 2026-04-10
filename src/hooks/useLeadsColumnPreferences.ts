import { useState, useCallback } from "react";

const STORAGE_KEY = "leads-column-prefs";

export interface ColumnDef {
  key: string;
  label: string;
}

export const ALL_COLUMNS: ColumnDef[] = [
  { key: "lead_number", label: "Lead #" },
  { key: "nome", label: "Nome" },
  { key: "empresa", label: "Empresa" },
  { key: "telefone", label: "Telefone" },
  { key: "email", label: "Email" },
  { key: "sdr_name", label: "SDR" },
  { key: "status_name", label: "Status" },
  { key: "classificacao", label: "Classificação" },
  { key: "campaign", label: "Campanha" },
  { key: "source_name", label: "Source" },
  { key: "created_at", label: "Criado em" },
];

const DEFAULT_VISIBLE = ALL_COLUMNS.map((c) => c.key);

interface Prefs {
  visible: string[];
  order: string[];
  widths: Record<string, number>;
}

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        visible: parsed.visible ?? DEFAULT_VISIBLE,
        order: parsed.order ?? DEFAULT_VISIBLE,
        widths: parsed.widths ?? {},
      };
    }
  } catch {}
  return { visible: [...DEFAULT_VISIBLE], order: [...DEFAULT_VISIBLE], widths: {} };
}

export function useLeadsColumnPreferences() {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);

  const save = useCallback((next: Prefs) => {
    setPrefs(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const toggleColumn = useCallback(
    (key: string) => {
      const next = { ...prefs };
      if (next.visible.includes(key)) {
        next.visible = next.visible.filter((k) => k !== key);
      } else {
        next.visible = [...next.visible, key];
      }
      save(next);
    },
    [prefs, save]
  );

  const reorderColumns = useCallback(
    (newOrder: string[]) => {
      save({ ...prefs, order: newOrder });
    },
    [prefs, save]
  );

  const setColumnWidth = useCallback(
    (key: string, width: number) => {
      save({ ...prefs, widths: { ...prefs.widths, [key]: width } });
    },
    [prefs, save]
  );

  const orderedVisible = prefs.order.filter((k) => prefs.visible.includes(k));

  return {
    allColumns: ALL_COLUMNS,
    visibleKeys: prefs.visible,
    orderedVisible,
    columnWidths: prefs.widths,
    toggleColumn,
    reorderColumns,
    setColumnWidth,
  };
}

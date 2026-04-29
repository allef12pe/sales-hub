// Utilitários de semana — segunda a domingo, ancorados em UTC-3 (Brasília).
//
// Retornamos strings yyyy-mm-dd, que é o formato que tanto a Nutshell
// (filter[dateMin]/dateMax e createdTime) quanto a RPC do Supabase aceitam.
//
// Usamos `Intl` para extrair os componentes da data em America/Sao_Paulo
// independentemente do fuso do navegador/servidor.

const TZ = "America/Sao_Paulo";

interface YMD {
  y: number;
  m: number;
  d: number;
}

function toBrasiliaParts(date: Date): YMD {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: undefined,
  });
  // en-CA produz "yyyy-mm-dd"
  const [y, m, d] = fmt.format(date).split("-").map(Number);
  return { y, m, d };
}

function brasiliaWeekday(date: Date): number {
  // 1 = Mon ... 7 = Sun
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" });
  const wk = fmt.format(date);
  const map: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return map[wk] ?? 1;
}

function ymdToISO({ y, m, d }: YMD): string {
  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
}

function addDays(ymd: YMD, delta: number): YMD {
  // Usar UTC para evitar saltos de fuso ao incrementar
  const utc = new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d));
  utc.setUTCDate(utc.getUTCDate() + delta);
  return { y: utc.getUTCFullYear(), m: utc.getUTCMonth() + 1, d: utc.getUTCDate() };
}

export interface WeekRange {
  start: string; // yyyy-mm-dd — segunda-feira (Brasília)
  end: string;   // yyyy-mm-dd — domingo (Brasília)
}

/**
 * Retorna a semana (segunda → domingo) que contém a data informada,
 * ancorada em UTC-3 (Brasília). Se nenhuma data for passada, usa "agora".
 */
export function getCurrentWeekRange(reference: Date = new Date()): WeekRange {
  const today = toBrasiliaParts(reference);
  const wd = brasiliaWeekday(reference); // 1..7
  const start = addDays(today, -(wd - 1));
  const end = addDays(start, 6);
  return { start: ymdToISO(start), end: ymdToISO(end) };
}

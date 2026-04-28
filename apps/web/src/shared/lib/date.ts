/**
 * Retorna a distância relativa de uma data até agora.
 * Ex: "há 3 dias", "há 2 meses"
 * Usa Intl.RelativeTimeFormat — sem dependências externas.
 */
export function formatDistanceToNow(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

  if (diffSec < 60) return rtf.format(-diffSec, "second");
  if (diffSec < 3600) return rtf.format(-Math.floor(diffSec / 60), "minute");
  if (diffSec < 86400) return rtf.format(-Math.floor(diffSec / 3600), "hour");
  if (diffSec < 2592000) return rtf.format(-Math.floor(diffSec / 86400), "day");
  if (diffSec < 31536000) return rtf.format(-Math.floor(diffSec / 2592000), "month");
  return rtf.format(-Math.floor(diffSec / 31536000), "year");
}

/**
 * Formata uma data no padrão brasileiro: dd/MM/yyyy
 */
export function formatDate(dateString: string): string {
  return new Intl.DateTimeFormat("pt-BR").format(new Date(dateString));
}

/**
 * Formata apenas a hora: HH:mm
 */
export function formatTime(dateString: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateString));
}

/**
 * Formata data e hora no padrão brasileiro: dd/MM/yyyy HH:mm
 */
export function formatDateTime(dateString: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateString));
}

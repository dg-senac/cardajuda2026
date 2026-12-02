/** Utilitários de apresentação. Datas do backend chegam como AAAA-MM-DD. */

const pad = (n: number) => String(n).padStart(2, "0");

/** Data local no formato AAAA-MM-DD (o mesmo das colunas `date`). */
export function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIso(now: Date = new Date()): string {
  return isoDate(now);
}

/** Soma dias a uma data ISO sem passar pelo fuso (evita o erro do horário de verão). */
export function shiftIsoDate(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return isoDate(new Date(year, month - 1, day + days));
}

/** "2026-12-05" -> "05/12/2026". Texto fora do formato volta como está. */
export function dateBR(value: string): string {
  const iso = String(value ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return String(value ?? "");
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

/** "2026-12-05" -> "sábado, 5 de dezembro" */
export function dateLongBR(value: string): string {
  const iso = String(value ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return String(value ?? "");
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function dateTimeBR(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value ?? "");
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "hoje", "amanhã", "ontem" ou a data curta. */
export function relativeDayBR(value: string, today: string = todayIso()): string {
  const iso = String(value ?? "").slice(0, 10);
  if (iso === today) return "hoje";
  if (iso === shiftIsoDate(today, 1)) return "amanhã";
  if (iso === shiftIsoDate(today, -1)) return "ontem";
  return dateBR(iso);
}

export function currencyBR(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "52998224725" -> "529.982.247-25" (o banco guarda só os dígitos). */
export function formatCpf(cpf: string): string {
  const digitos = String(cpf ?? "").replace(/\D/g, "");
  if (digitos.length !== 11) return String(cpf ?? "");
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}

export function firstName(nome: string): string {
  return nome.trim().split(/\s+/)[0] || nome;
}

export function initials(nome: string): string {
  const parts = nome.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Remove acentos e caixa para a busca local não depender de digitação exata. */
export function normalizeSearch(term: string): string {
  return term
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesSearch(term: string, ...values: (string | number | null | undefined)[]): boolean {
  const needle = normalizeSearch(term);
  if (!needle) return true;
  return values.some((value) => normalizeSearch(String(value ?? "")).includes(needle));
}

import { ConvexError } from "convex/values";

export const fmt = (n: number) => n.toLocaleString("vi-VN") + "đ";

/** "1.250.000" / "1250000" / "1,25tr" → 1250000 (null if empty/invalid). */
export function parseMoney(raw: string): number | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  const k = s.match(/^(\d+(?:[.,]\d+)?)\s*(k|tr|m)$/);
  if (k) {
    const n = Number(k[1].replace(",", "."));
    return Math.round(n * (k[2] === "k" ? 1_000 : 1_000_000));
  }
  const digits = s.replace(/[.\s,đ]/g, "");
  if (!/^\d+$/.test(digits)) return null;
  return Number(digits);
}

export const groupDigits = (digits: string) =>
  digits.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export function today() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function errorMessage(e: unknown) {
  if (e instanceof ConvexError && typeof e.data === "string") return e.data;
  if (e instanceof Error) return e.message;
  return "Có lỗi xảy ra, thử lại nhé.";
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[parts.length - 1] : parts[0]).slice(0, 2).toUpperCase();
}

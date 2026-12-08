import { ReactNode } from "react";
import { Receipt, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmt, formatDate } from "@/lib/format";
import { Empty } from "@/components/Section";

export type HistoryEntry = {
  kind: "meal" | "payment";
  id: string;
  date: string;
  title: string;
  amount: number;
};

/** A friend's debt timeline: meals add debt (+), payments reduce it (−). */
export function Timeline({
  items,
  renderAction,
}: {
  items: HistoryEntry[];
  renderAction?: (item: HistoryEntry) => ReactNode;
}) {
  if (items.length === 0) return <Empty>Chưa có giao dịch nào.</Empty>;
  return (
    <ul className="space-y-2">
      {items.map((it) => {
        const meal = it.kind === "meal";
        return (
          <li key={it.kind + it.id} className="flex items-center gap-3 rounded-xl border bg-white px-3 py-2.5">
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                meal ? "bg-orange-100 text-orange-600" : "bg-emerald-100 text-emerald-700",
              )}
            >
              {meal ? <Receipt className="h-4 w-4" /> : <Wallet className="h-4 w-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{it.title}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(it.date)} · {meal ? "Bữa ăn" : "Đã trả"}
              </p>
            </div>
            <span className={cn("tabular text-sm font-bold", meal ? "text-owe" : "text-success")}>
              {meal ? "+" : "−"}
              {fmt(it.amount)}
            </span>
            {renderAction?.(it)}
          </li>
        );
      })}
    </ul>
  );
}

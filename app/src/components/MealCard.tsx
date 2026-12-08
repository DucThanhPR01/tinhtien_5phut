import { ReactNode } from "react";
import { fmt, formatDate } from "@/lib/format";

export type MealEntry = {
  _id: string;
  date: string;
  title: string;
  total: number;
  ownerShare: number;
  shares: { friendId: string; name: string; amount: number }[];
};

export function MealCard({ meal, action }: { meal: MealEntry; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-bold">{meal.title}</p>
          <p className="text-xs text-muted-foreground">{formatDate(meal.date)}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="tabular text-lg font-extrabold">{fmt(meal.total)}</span>
          {action}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {meal.shares.map((s) => (
          <span key={s.friendId} className="tabular rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-800">
            {s.name} · {fmt(s.amount)}
          </span>
        ))}
      </div>
    </div>
  );
}

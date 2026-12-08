import { useMutation, useQuery } from "convex/react";
import { Trash2 } from "lucide-react";
import { api } from "../../../convexdb/_generated/api";
import { Empty, SectionTitle } from "@/components/Section";
import { Loading } from "@/components/Loading";
import { MealCard } from "@/components/MealCard";
import { fmt, formatDate } from "@/lib/format";

export function HistoryTab() {
  const meals = useQuery(api.meals.listRecent, { limit: 50 });
  const payments = useQuery(api.payments.listRecent, { limit: 50 });
  const removeMeal = useMutation(api.meals.remove);
  const removePayment = useMutation(api.payments.remove);

  if (meals === undefined || payments === undefined) return <Loading />;

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">Lịch sử</h1>

      <SectionTitle>Bữa ăn gần đây</SectionTitle>
      {meals.length === 0 ? (
        <Empty>Chưa có bữa ăn nào.</Empty>
      ) : (
        <div className="space-y-2">
          {meals.map((m) => (
            <MealCard
              key={m._id}
              meal={m}
              action={
                <button
                  title="Xoá bữa ăn"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    if (confirm(`Xoá bữa "${m.title}"? Số nợ của mọi người sẽ được trừ lại.`))
                      void removeMeal({ mealId: m._id });
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              }
            />
          ))}
        </div>
      )}

      <SectionTitle>Khoản đã trả</SectionTitle>
      {payments.length === 0 ? (
        <Empty>Chưa ai trả khoản nào.</Empty>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-sm">
          {payments.map((p) => (
            <li key={p._id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {formatDate(p.date)}
                  {p.note && ` · ${p.note}`}
                </p>
              </div>
              <span className="tabular font-bold text-success">−{fmt(p.amount)}</span>
              <button
                title="Xoá khoản trả"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => {
                  if (confirm(`Xoá khoản trả ${fmt(p.amount)} của ${p.name}?`))
                    void removePayment({ paymentId: p._id });
                }}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

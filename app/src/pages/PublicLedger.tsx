import { useState } from "react";
import { Logo } from "@/components/Logo";
import { useQuery } from "convex/react";
import { ChevronRight } from "lucide-react";
import { api } from "../../convexdb/_generated/api";
import type { Id } from "../../convexdb/_generated/dataModel";
import { Avatar } from "@/components/Avatar";
import { BalanceBadge } from "@/components/Balance";
import { Empty, SectionTitle } from "@/components/Section";
import { Loading } from "@/components/Loading";
import { MealCard } from "@/components/MealCard";
import { Timeline } from "@/components/Timeline";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { fmt } from "@/lib/format";

/** Read-only page friends open via the shared link. */
export function PublicLedger({ token }: { token: string }) {
  const data = useQuery(api.public.ledger, { token });
  const [open, setOpen] = useState<Id<"friends"> | null>(null);

  if (data === undefined) return <Loading />;
  if (data === null)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="text-5xl">🔒</div>
        <h1 className="mt-4 text-xl font-bold">Link không còn hiệu lực</h1>
        <p className="mt-2 text-muted-foreground">Hỏi lại người giữ sổ để lấy link mới nhé.</p>
      </div>
    );

  const owing = data.friends.filter((f) => f.balance > 0);
  const total = owing.reduce((s, f) => s + f.balance, 0);

  return (
    <div className="min-h-screen pb-12">
      <header className="bg-gradient-to-br from-orange-500 to-rose-500 px-4 pb-16 pt-8 text-white">
        <div className="mx-auto max-w-xl">
          <p className="flex items-center gap-2 text-sm font-medium text-white/80">
            <Logo className="h-6 w-6 ring-2 ring-white/40 rounded-md" /> Tính tiền 5 phút
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{data.name}</h1>
          <p className="mt-4 text-sm text-white/85">Tổng còn nợ</p>
          <p className="tabular text-4xl font-extrabold">{fmt(total)}</p>
        </div>
      </header>

      <main className="mx-auto -mt-10 max-w-xl px-4">
        {data.friends.length === 0 ? (
          <Empty>Sổ còn trống.</Empty>
        ) : (
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-lg shadow-orange-900/5">
            {data.friends.map((f) => (
              <li key={f._id}>
                <button onClick={() => setOpen(f._id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-orange-50/60">
                  <Avatar name={f.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{f.name}</p>
                    <BalanceBadge balance={f.balance} className="text-sm" />
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <SectionTitle>Bữa ăn gần đây</SectionTitle>
        {data.meals.length === 0 ? (
          <Empty>Chưa có bữa ăn nào.</Empty>
        ) : (
          <div className="space-y-2">
            {data.meals.map((m) => (
              <MealCard key={m._id} meal={m} />
            ))}
          </div>
        )}
        <p className="mt-8 text-center text-xs text-muted-foreground">Trang chỉ để xem · tự cập nhật khi có thay đổi</p>
      </main>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl bg-background p-5">
          {open && <PublicFriend token={token} friendId={open} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PublicFriend({ token, friendId }: { token: string; friendId: Id<"friends"> }) {
  const data = useQuery(api.public.friend, { token, friendId });
  if (data === undefined) return <Loading />;
  if (data === null) return <p>Không tìm thấy.</p>;
  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <Avatar name={data.friend.name} className="h-14 w-14 text-lg" />
        <div>
          <DialogTitle className="text-xl font-extrabold">{data.friend.name}</DialogTitle>
          <DialogDescription asChild>
            <div>
              <BalanceBadge balance={data.friend.balance} className="text-base" />
            </div>
          </DialogDescription>
        </div>
      </div>
      <Timeline items={data.history} />
    </div>
  );
}

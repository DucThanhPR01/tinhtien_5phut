import { FormEvent, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ChevronRight, UserPlus } from "lucide-react";
import { api } from "../../../convexdb/_generated/api";
import type { Id } from "../../../convexdb/_generated/dataModel";
import { Avatar } from "@/components/Avatar";
import { BalanceBadge } from "@/components/Balance";
import { Empty, SectionTitle, inputClass } from "@/components/Section";
import { Loading } from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { errorMessage, fmt } from "@/lib/format";

export function Overview({
  onOpenFriend,
  onAddMeal,
}: {
  onOpenFriend: (id: Id<"friends">) => void;
  onAddMeal: () => void;
}) {
  const friends = useQuery(api.friends.list);
  if (friends === undefined) return <Loading />;

  const active = friends.filter((f) => !f.archived || f.balance !== 0);
  const owing = active.filter((f) => f.balance > 0);
  const totalOwed = owing.reduce((s, f) => s + f.balance, 0);

  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 via-orange-500 to-rose-500 p-5 text-white shadow-xl shadow-orange-600/25">
        <div className="absolute -right-6 -top-6 text-[110px] opacity-15">💸</div>
        <p className="text-sm font-medium text-white/85">Mọi người đang nợ bạn</p>
        <p className="tabular mt-1 text-4xl font-extrabold tracking-tight">{fmt(totalOwed)}</p>
        <p className="mt-2 text-sm text-white/85">
          {owing.length > 0 ? `${owing.length} người còn nợ` : "Không ai nợ bạn cả 🎉"}
        </p>
        <Button onClick={onAddMeal} variant="secondary" className="mt-4 h-10 rounded-xl bg-white font-bold text-orange-600 hover:bg-orange-50">
          + Ghi bữa ăn mới
        </Button>
      </div>

      <SectionTitle>Bạn bè</SectionTitle>
      {active.length === 0 ? (
        <Empty>Chưa có ai. Thêm bạn bè bên dưới để bắt đầu ghi nợ.</Empty>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-sm">
          {active.map((f) => (
            <li key={f._id}>
              <button
                onClick={() => onOpenFriend(f._id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-orange-50/60 active:bg-orange-50"
              >
                <Avatar name={f.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {f.name}
                    {f.archived && <span className="ml-1 text-xs text-muted-foreground">(ẩn)</span>}
                  </p>
                  <BalanceBadge balance={f.balance} className="text-sm" />
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <AddFriend />
    </div>
  );
}

function AddFriend() {
  const add = useMutation(api.friends.add);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await add({ name });
      setName("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="mt-3">
      <div className="flex gap-2">
        <input
          className={inputClass}
          placeholder="Tên người bạn"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" disabled={busy || !name.trim()} className="h-11 shrink-0 rounded-xl px-4 font-semibold">
          <UserPlus className="mr-1.5 h-4 w-4" /> Thêm
        </Button>
      </div>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </form>
  );
}

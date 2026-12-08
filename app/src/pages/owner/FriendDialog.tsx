import { FormEvent, useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Archive, ArchiveRestore, Pencil, Trash2 } from "lucide-react";
import { api } from "../../../convexdb/_generated/api";
import type { Id } from "../../../convexdb/_generated/dataModel";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/Avatar";
import { BalanceBadge } from "@/components/Balance";
import { MoneyInput } from "@/components/MoneyInput";
import { Field, Panel, SectionTitle, inputClass } from "@/components/Section";
import { Timeline } from "@/components/Timeline";
import { Loading } from "@/components/Loading";
import { errorMessage, fmt, groupDigits, parseMoney, today } from "@/lib/format";

export function FriendDialog({ friendId, onClose }: { friendId: Id<"friends"> | null; onClose: () => void }) {
  return (
    <Dialog open={friendId !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto rounded-3xl bg-background p-5">
        {friendId && <FriendDetail friendId={friendId} />}
      </DialogContent>
    </Dialog>
  );
}

function FriendDetail({ friendId }: { friendId: Id<"friends"> }) {
  const data = useQuery(api.friends.get, { friendId });
  const removePayment = useMutation(api.payments.remove);
  const setArchived = useMutation(api.friends.setArchived);
  const rename = useMutation(api.friends.rename);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");

  if (data === undefined) return <Loading />;
  const { friend, history } = data;

  return (
    <div>
      <div className="flex items-center gap-3">
        <Avatar name={friend.name} className="h-14 w-14 text-lg" />
        <div className="min-w-0 flex-1">
          {editing ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                rename({ friendId, name })
                  .then(() => setEditing(false))
                  .catch((err) => alert(errorMessage(err)));
              }}
            >
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
              <Button type="submit" className="h-11 rounded-xl">Lưu</Button>
            </form>
          ) : (
            <DialogTitle className="flex items-center gap-2 text-xl font-extrabold">
              {friend.name}
              <button onClick={() => { setName(friend.name); setEditing(true); }} className="text-muted-foreground hover:text-foreground">
                <Pencil className="h-4 w-4" />
              </button>
            </DialogTitle>
          )}
          <DialogDescription asChild>
            <div>
              <BalanceBadge balance={friend.balance} className="text-base" />
            </div>
          </DialogDescription>
        </div>
      </div>

      <RecordPayment friendId={friendId} balance={friend.balance} />

      <SectionTitle>Lịch sử</SectionTitle>
      <Timeline
        items={history}
        renderAction={(it) =>
          it.kind === "payment" ? (
            <button
              title="Xoá khoản trả"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => {
                if (confirm(`Xoá khoản trả ${fmt(it.amount)}?`))
                  void removePayment({ paymentId: it.id as Id<"payments"> });
              }}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null
        }
      />

      <div className="mt-6 border-t pt-4">
        <Button
          variant="ghost"
          className="w-full rounded-xl text-muted-foreground"
          onClick={() => void setArchived({ friendId, archived: !friend.archived })}
        >
          {friend.archived ? <ArchiveRestore className="mr-2 h-4 w-4" /> : <Archive className="mr-2 h-4 w-4" />}
          {friend.archived ? "Hiện lại người này" : "Ẩn người này khỏi danh sách"}
        </Button>
      </div>
    </div>
  );
}

function RecordPayment({ friendId, balance }: { friendId: Id<"friends">; balance: number }) {
  const record = useMutation(api.payments.record);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAmount("");
    setError(null);
  }, [friendId]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const value = parseMoney(amount);
    if (!value) return setError("Nhập số tiền đã trả.");
    let allowOverpay = false;
    if (value > balance) {
      if (!confirm(`Số tiền lớn hơn số đang nợ (${fmt(Math.max(balance, 0))}). Vẫn ghi nhận phần dư?`)) return;
      allowOverpay = true;
    }
    setBusy(true);
    try {
      await record({ friendId, amount: value, date, note, allowOverpay });
      setAmount("");
      setNote("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="mt-4 space-y-3 border-emerald-200 bg-emerald-50/60">
      <p className="font-bold text-emerald-800">Ghi khoản đã trả</p>
      <Field label="Số tiền">
        <div className="flex gap-2">
          <MoneyInput className="flex-1" value={amount} onChange={setAmount} />
          {balance > 0 && (
            <Button type="button" variant="outline" className="h-11 rounded-xl bg-white" onClick={() => setAmount(groupDigits(String(balance)))}>
              Trả hết
            </Button>
          )}
        </div>
      </Field>
      <form onSubmit={(e) => void submit(e)} className="space-y-3">
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <input type="date" className={inputClass + " w-[9.5rem]"} value={date} onChange={(e) => setDate(e.target.value)} required />
          <input className={inputClass} placeholder="Ghi chú (vd: chuyển khoản)" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-xl bg-emerald-600 font-bold hover:bg-emerald-700">
          {busy ? "Đang lưu…" : "Ghi nhận"}
        </Button>
      </form>
    </Panel>
  );
}

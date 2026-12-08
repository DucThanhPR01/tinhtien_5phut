import { FormEvent, useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Check } from "lucide-react";
import { api } from "../../../convexdb/_generated/api";
import type { Id } from "../../../convexdb/_generated/dataModel";
import { splitMeal } from "../../../convexdb/lib/split";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/MoneyInput";
import { Empty, Field, Panel, inputClass } from "@/components/Section";
import { Loading } from "@/components/Loading";
import { cn } from "@/lib/utils";
import { errorMessage, fmt, parseMoney, today } from "@/lib/format";

export function AddMeal({ onDone }: { onDone: () => void }) {
  const friends = useQuery(api.friends.list);
  const create = useMutation(api.meals.create);

  const [date, setDate] = useState(today());
  const [title, setTitle] = useState("");
  const [total, setTotal] = useState("");
  const [picked, setPicked] = useState<Id<"friends">[]>([]);
  const [includeOwner, setIncludeOwner] = useState(true);
  const [custom, setCustom] = useState(false);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const totalNum = parseMoney(total) ?? 0;
  const active = friends?.filter((f) => !f.archived) ?? [];
  const nameOf = (id: Id<"friends">) => active.find((f) => f._id === id)?.name ?? "?";

  const preview = useMemo(() => {
    if (totalNum <= 0 || picked.length === 0) return null;
    if (custom) {
      const values = picked.map((id) => parseMoney(amounts[id] ?? "") ?? 0);
      const sum = values.reduce((s, a) => s + a, 0);
      return { perFriend: null, ownerShare: totalNum - sum };
    }
    return splitMeal(totalNum, picked.length, includeOwner);
  }, [totalNum, picked, includeOwner, custom, amounts]);

  if (friends === undefined) return <Loading />;

  function toggle(id: Id<"friends">) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (totalNum <= 0) return setError("Nhập tổng tiền bữa ăn.");
    if (picked.length === 0) return setError("Chọn ít nhất 1 người ăn cùng.");
    if (custom && preview && preview.ownerShare < 0)
      return setError("Tổng tiền từng người đang vượt quá tổng bữa.");
    setBusy(true);
    try {
      await create({
        date,
        title: title.trim() || "Bữa ăn",
        total: totalNum,
        friendIds: picked,
        includeOwner,
        customAmounts: custom ? picked.map((id) => parseMoney(amounts[id] ?? "") ?? 0) : undefined,
      });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4">
      <h1 className="text-2xl font-extrabold tracking-tight">Ghi bữa ăn bạn đã trả</h1>

      <Panel className="space-y-4">
        <Field label="Tổng tiền">
          <MoneyInput value={total} onChange={setTotal} size="lg" autoFocus />
        </Field>
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field label="Tên bữa">
            <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="vd: Lẩu Thái" />
          </Field>
          <Field label="Ngày">
            <input type="date" className={cn(inputClass, "w-[9.5rem]")} value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
        </div>
      </Panel>

      <Panel>
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold">Ai ăn cùng?</span>
          {active.length > 0 && (
            <button
              type="button"
              className="text-sm font-semibold text-primary"
              onClick={() => setPicked(picked.length === active.length ? [] : active.map((f) => f._id))}
            >
              {picked.length === active.length ? "Bỏ chọn" : "Chọn hết"}
            </button>
          )}
        </div>
        {active.length === 0 ? (
          <Empty>Thêm bạn bè ở tab Tổng quan trước nhé.</Empty>
        ) : (
          <div className="flex flex-wrap gap-2">
            {active.map((f) => {
              const on = picked.includes(f._id);
              return (
                <button
                  type="button"
                  key={f._id}
                  onClick={() => toggle(f._id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition active:scale-95",
                    on ? "border-primary bg-primary text-white shadow-md shadow-primary/30" : "bg-white hover:border-primary/50",
                  )}
                >
                  {on && <Check className="h-4 w-4" strokeWidth={3} />}
                  {f.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-4 space-y-2 border-t pt-4">
          <Switch checked={includeOwner} onChange={setIncludeOwner} label="Mình cũng ăn bữa này" />
          <Switch checked={custom} onChange={setCustom} label="Mỗi người một số tiền khác nhau" />
        </div>
      </Panel>

      {custom && picked.length > 0 && (
        <Panel className="space-y-2">
          <p className="text-sm font-semibold">Số tiền từng người</p>
          {picked.map((id) => (
            <div key={id} className="flex items-center gap-3">
              <span className="w-28 truncate font-medium">{nameOf(id)}</span>
              <MoneyInput
                className="flex-1"
                value={amounts[id] ?? ""}
                onChange={(v) => setAmounts((a) => ({ ...a, [id]: v }))}
              />
            </div>
          ))}
        </Panel>
      )}

      {preview && (
        <Panel className="border-orange-200 bg-orange-50/70">
          {preview.perFriend !== null && (
            <Row label="Mỗi người bạn nợ" value={fmt(preview.perFriend)} strong />
          )}
          <Row
            label={includeOwner ? "Phần của bạn (kèm phần lẻ)" : "Phần lẻ bạn chịu"}
            value={fmt(preview.ownerShare)}
            danger={preview.ownerShare < 0}
          />
        </Panel>
      )}

      {error && <p className="text-sm font-medium text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl text-base font-bold shadow-lg shadow-primary/30">
        {busy ? "Đang lưu…" : "Lưu bữa ăn"}
      </Button>
    </form>
  );
}

function Row({ label, value, strong, danger }: { label: string; value: string; strong?: boolean; danger?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={cn("tabular", strong ? "text-xl font-extrabold text-primary" : "font-semibold", danger && "text-destructive")}>
        {value}
      </span>
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex w-full items-center justify-between py-1 text-left">
      <span className="text-sm font-medium">{label}</span>
      <span className={cn("relative h-6 w-11 rounded-full transition", checked ? "bg-primary" : "bg-stone-300")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  );
}

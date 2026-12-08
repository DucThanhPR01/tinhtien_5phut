import { useState } from "react";
import { X } from "lucide-react";
import { quickSplit, type QuickResult } from "../../../convexdb/lib/split";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/MoneyInput";
import { Panel, SectionTitle, inputClass } from "@/components/Section";
import { cn } from "@/lib/utils";
import { fmt, parseMoney } from "@/lib/format";

type Row = { key: number; name: string; paid: string };
let nextKey = 0;
const blank = (): Row => ({ key: nextKey++, name: "", paid: "" });

/** One-off split where several people may have paid. Nothing is saved. */
export function QuickSplit() {
  const [rows, setRows] = useState<Row[]>(() => [blank(), blank(), blank()]);
  const [result, setResult] = useState<QuickResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const update = (key: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function calculate() {
    setError(null);
    setResult(null);
    try {
      const people = [];
      for (const r of rows) {
        const name = r.name.trim();
        if (!name && !r.paid) continue;
        if (!name) throw new Error("Có dòng nhập tiền nhưng thiếu tên.");
        people.push({ name, paid: parseMoney(r.paid) ?? 0 });
      }
      const names = people.map((p) => p.name.toLowerCase());
      if (new Set(names).size !== names.length) throw new Error("Tên bị trùng, hãy đặt tên khác nhau.");
      setResult(quickSplit(people));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">Chia nhanh</h1>
      <p className="mt-1 text-sm text-muted-foreground">Tính cho 1 bữa nhiều người cùng trả. Không lưu vào sổ nợ.</p>

      <Panel className="mt-4 space-y-2">
        <div className="flex gap-2 px-1 text-xs font-semibold text-muted-foreground">
          <span className="flex-[1.2]">Tên</span>
          <span className="flex-1 text-right">Đã trả</span>
          <span className="w-9" />
        </div>
        {rows.map((r) => (
          <div key={r.key} className="flex items-center gap-2">
            <input className={cn(inputClass, "min-w-0 flex-[1.2]")} placeholder="Tên" value={r.name} onChange={(e) => update(r.key, { name: e.target.value })} />
            <MoneyInput className="min-w-0 flex-1" value={r.paid} onChange={(v) => update(r.key, { paid: v })} />
            <button className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-rose-50 hover:text-destructive" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="secondary" className="rounded-xl" onClick={() => setRows((rs) => [...rs, blank()])}>
            + Thêm người
          </Button>
          <Button variant="ghost" className="rounded-xl" onClick={() => { setRows([blank(), blank(), blank()]); setResult(null); setError(null); }}>
            Làm lại
          </Button>
          <Button className="flex-1 rounded-xl font-bold" onClick={calculate}>
            Tính tiền
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </Panel>

      {result && (
        <>
          <Panel className="mt-4">
            <Line label="Tổng chi" value={fmt(result.total)} />
            <Line label="Số người" value={String(result.n)} />
            <Line label="Mỗi người" value={fmt(result.base)} strong />
            {result.remainder > 0 && <Line label={`Phần lẻ (${result.topName} chịu thêm)`} value={fmt(result.remainder)} />}
            <div className="mt-3 divide-y border-t">
              {result.people.map((p) => (
                <div key={p.name} className="flex items-center justify-between py-2 text-sm">
                  <span className="font-medium">{p.name}</span>
                  <span
                    className={cn(
                      "tabular font-semibold",
                      p.balance > 0 ? "text-success" : p.balance < 0 ? "text-owe" : "text-muted-foreground",
                    )}
                  >
                    {p.balance > 0 ? `Nhận lại ${fmt(p.balance)}` : p.balance < 0 ? `Cần trả ${fmt(-p.balance)}` : "Đã đủ"}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
          <SectionTitle>Chuyển khoản</SectionTitle>
          {result.transfers.length === 0 ? (
            <Panel className="text-center text-muted-foreground">Không ai cần chuyển tiền 🎉</Panel>
          ) : (
            <ul className="space-y-2">
              {result.transfers.map((t, i) => (
                <li key={i} className="flex items-center justify-between rounded-xl border bg-white px-4 py-3">
                  <span className="font-medium">
                    {t.from} <span className="text-muted-foreground">→</span> {t.to}
                  </span>
                  <span className="tabular font-bold">{fmt(t.amt)}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between py-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={cn("tabular", strong ? "text-lg font-extrabold text-primary" : "font-semibold")}>{value}</span>
    </div>
  );
}

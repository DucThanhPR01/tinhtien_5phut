import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import { Check, Copy, ExternalLink, RefreshCw } from "lucide-react";
import { api } from "../../../convexdb/_generated/api";
import { Button } from "@/components/ui/button";
import { Field, Panel, inputClass } from "@/components/Section";
import { errorMessage } from "@/lib/format";

export function ShareTab({ ledger }: { ledger: { name: string; shareToken: string } }) {
  const rotate = useMutation(api.ledger.rotateShareToken);
  const rename = useMutation(api.ledger.rename);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState(ledger.name);
  const [msg, setMsg] = useState<string | null>(null);

  const link = `${window.location.origin}/s/${ledger.shareToken}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt("Copy link này:", link);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: ledger.name, text: "Xem ai đang nợ bao nhiêu trong nhóm mình:", url: link });
      } catch {
        /* user cancelled */
      }
    } else {
      await copy();
    }
  }

  async function saveName(e: FormEvent) {
    e.preventDefault();
    try {
      await rename({ name });
      setMsg("Đã lưu tên sổ.");
    } catch (err) {
      setMsg(errorMessage(err));
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold tracking-tight">Chia sẻ sổ nợ</h1>

      <Panel className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Gửi link này vào nhóm Zalo/Messenger. Ai có link đều <b>xem</b> được số nợ và lịch sử, nhưng không sửa được.
        </p>
        <div className="break-all rounded-xl bg-muted px-3 py-2.5 font-mono text-xs">{link}</div>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => void copy()} variant="outline" className="h-11 rounded-xl bg-white font-semibold">
            {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
            {copied ? "Đã copy" : "Copy link"}
          </Button>
          <Button onClick={() => void share()} className="h-11 rounded-xl font-semibold">
            Gửi link
          </Button>
        </div>
        <a href={link} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1 text-sm font-semibold text-primary">
          Xem thử trang bạn bè thấy <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </Panel>

      <Panel>
        <form onSubmit={(e) => void saveName(e)} className="space-y-2">
          <Field label="Tên sổ (hiện trên trang chia sẻ)">
            <div className="flex gap-2">
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
              <Button type="submit" className="h-11 rounded-xl">Lưu</Button>
            </div>
          </Field>
          {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
        </form>
      </Panel>

      <Panel className="border-rose-200">
        <p className="font-semibold">Đổi link</p>
        <p className="mt-1 text-sm text-muted-foreground">Link cũ sẽ không mở được nữa. Dùng khi lỡ gửi nhầm người.</p>
        <Button
          variant="outline"
          className="mt-3 rounded-xl border-rose-300 bg-white text-rose-700 hover:bg-rose-50"
          onClick={() => {
            if (confirm("Tạo link mới? Link cũ sẽ ngừng hoạt động.")) void rotate();
          }}
        >
          <RefreshCw className="mr-2 h-4 w-4" /> Tạo link mới
        </Button>
      </Panel>
    </div>
  );
}

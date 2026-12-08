import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { Calculator, History as HistoryIcon, Home, LogOut, Plus, Share2 } from "lucide-react";
import { api } from "../../convexdb/_generated/api";
import type { Id } from "../../convexdb/_generated/dataModel";
import { cn } from "@/lib/utils";
import { Loading } from "@/components/Loading";
import { Overview } from "./owner/Overview";
import { AddMeal } from "./owner/AddMeal";
import { HistoryTab } from "./owner/History";
import { QuickSplit } from "./owner/QuickSplit";
import { ShareTab } from "./owner/Share";
import { FriendDialog } from "./owner/FriendDialog";

export type Tab = "home" | "add" | "history" | "quick" | "share";

const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Tổng quan", icon: Home },
  { id: "history", label: "Lịch sử", icon: HistoryIcon },
  { id: "add", label: "Thêm bữa", icon: Plus },
  { id: "quick", label: "Chia nhanh", icon: Calculator },
  { id: "share", label: "Chia sẻ", icon: Share2 },
];

export function OwnerApp() {
  const ledger = useQuery(api.ledger.getMine);
  const ensure = useMutation(api.ledger.ensureMine);
  const { signOut } = useAuthActions();
  const [tab, setTab] = useState<Tab>("home");
  const [openFriend, setOpenFriend] = useState<Id<"friends"> | null>(null);

  useEffect(() => {
    if (ledger === null) void ensure();
  }, [ledger, ensure]);

  if (!ledger) return <Loading label="Đang mở sổ nợ…" />;

  return (
    <div className="min-h-screen pb-28">
      <header className="sticky top-0 z-20 border-b border-orange-200/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Logo className="h-8 w-8" />
            <span className="text-lg font-extrabold tracking-tight">{ledger.name}</span>
          </div>
          <button
            onClick={() => void signOut()}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted"
          >
            <LogOut className="h-4 w-4" /> Thoát
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-4">
        {tab === "home" && <Overview onOpenFriend={setOpenFriend} onAddMeal={() => setTab("add")} />}
        {tab === "add" && <AddMeal onDone={() => setTab("home")} />}
        {tab === "history" && <HistoryTab />}
        {tab === "quick" && <QuickSplit />}
        {tab === "share" && <ShareTab ledger={ledger} />}
      </main>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-orange-200/70 bg-white/95 backdrop-blur">
        <div className="mx-auto grid max-w-xl grid-cols-5 px-2 pt-1.5">
          {tabs.map(({ id, label, icon: Icon }) =>
            id === "add" ? (
              <button key={id} onClick={() => setTab(id)} className="flex flex-col items-center">
                <span
                  className={cn(
                    "-mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/40 transition active:scale-95",
                    tab === id && "ring-4 ring-primary/25",
                  )}
                >
                  <Icon className="h-7 w-7" strokeWidth={2.5} />
                </span>
                <span className={cn("mt-1 text-[11px] font-semibold", tab === id ? "text-primary" : "text-muted-foreground")}>
                  {label}
                </span>
              </button>
            ) : (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition",
                  tab === id ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={tab === id ? 2.5 : 2} />
                {label}
              </button>
            ),
          )}
        </div>
      </nav>

      <FriendDialog friendId={openFriend} onClose={() => setOpenFriend(null)} />
    </div>
  );
}

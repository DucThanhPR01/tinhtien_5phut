import { cn } from "@/lib/utils";
import { fmt } from "@/lib/format";

/** Friend's balance from the owner's perspective: >0 owes, 0 settled, <0 prepaid. */
export function BalanceBadge({ balance, className }: { balance: number; className?: string }) {
  if (balance > 0)
    return (
      <span className={cn("tabular font-bold text-owe", className)}>Còn nợ {fmt(balance)}</span>
    );
  if (balance < 0)
    return (
      <span className={cn("tabular font-semibold text-sky-700", className)}>
        Dư {fmt(-balance)}
      </span>
    );
  return <span className={cn("font-semibold text-success", className)}>Đã hết nợ ✓</span>;
}

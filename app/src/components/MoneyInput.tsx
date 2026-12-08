import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { groupDigits } from "@/lib/format";

type Props = {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
  id?: string;
  size?: "md" | "lg";
};

/** Text input that keeps digits grouped as 1.000.000 while typing. */
export const MoneyInput = forwardRef<HTMLInputElement, Props>(function MoneyInput(
  { value, onChange, className, placeholder = "0", autoFocus, id, size = "md" },
  ref,
) {
  return (
    <div className={cn("relative", className)}>
      <input
        ref={ref}
        id={id}
        inputMode="numeric"
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(groupDigits(e.target.value.replace(/\D/g, "")))}
        className={cn(
          "tabular w-full rounded-xl border border-input bg-white pr-9 text-right font-semibold shadow-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15",
          size === "lg" ? "h-14 pl-4 text-2xl" : "h-11 pl-3 text-base",
        )}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
        đ
      </span>
    </div>
  );
});

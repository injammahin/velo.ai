import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-full border border-brand-100 bg-white px-5 py-2 text-[16px] sm:text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:bg-white focus-visible:border-brand-400 focus-visible:ring-4 focus-visible:ring-brand-500/10 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-brand-600 text-white",
        secondary: "border-brand-100 bg-brand-50 text-brand-700",
        success: "border-emerald-600/15 bg-emerald-500/10 text-emerald-700",
        warning: "border-amber-600/15 bg-amber-500/10 text-amber-700",
        destructive: "border-transparent bg-rose-500 text-white",
        bkash: "border-pink-600/15 bg-pink-500/10 text-bkash-600",
        outline: "border-slate-900/10 text-slate-700 bg-white/60",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };

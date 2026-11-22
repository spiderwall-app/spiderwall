import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  type: "button" | "submit" | "reset" | undefined;
  className?: string;
}

export default function PrimaryButton({
  children,
  loading,
  className,
  ...props
}: Props) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium 
        bg-(--brand-primary) text-white hover:bg-(--brand-primary-hover) transition-colors ${className} ${
          loading || props.disabled ? "opacity-60 pointer-events-none" : ""
        }`}
    >
      {loading && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  );
}

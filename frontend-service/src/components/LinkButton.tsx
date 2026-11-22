import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  type?: "button" | "submit" | "reset" | undefined;
  onClick: () => void;
  className?: string;
}

export default function LinkButton({
  children,
  onClick,
  className,
  ...props
}: Props) {
  return (
    <button
      {...props}
      onClick={onClick}
      className={`text-violet-400 hover:text-violet-300 font-medium transition-colors ${className} `}
    >
      {children}
    </button>
  );
}

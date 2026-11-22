import useTheme from "@/common/hooks/useTheme";
import { Check, Copy } from "lucide-react";
import { useState } from "react";

interface Props {
  value: string;
  addToast: (type: string, message: string, secondMessage?: string) => void;
}

function inputClsStatic(isDark: boolean) {
  return isDark
    ? "bg-white/5 border-white/10"
    : "bg-slate-900/[0.03] border-slate-200";
}

function CopyField({ value, addToast }: Props) {
  const { isDark } = useTheme();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setCopied(true);
      addToast && addToast("success", "Copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      addToast &&
        addToast("error", "Couldn't copy", "Please copy the link manually.");
    }
  };

  return (
    <div
      className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 ${inputClsStatic(isDark)}`}
    >
      <span
        className={`flex-1 min-w-0 truncate text-sm ${isDark ? "text-slate-300" : "text-slate-600"}`}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {value}
      </span>
      <button
        onClick={copy}
        className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
          copied
            ? isDark
              ? "bg-emerald-500/15 border-emerald-500/20 text-emerald-300"
              : "bg-emerald-50 border-emerald-200 text-emerald-600"
            : isDark
              ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
        }`}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export default CopyField;

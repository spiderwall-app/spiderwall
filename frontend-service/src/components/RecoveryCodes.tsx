import useTheme from "@/common/hooks/useTheme";
import useToast from "@/common/hooks/useToast";
import { Copy, Download } from "lucide-react";

interface Props {
  codes: Array<string>;
}

export default function RecoveryCodes({ codes }: Props) {
  const { isDark } = useTheme();
  const { addToast } = useToast();

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      addToast("success", "Copied to clipboard");
    } catch {
      addToast("info", "Copy the codes below manually");
    }
  };

  const download = () => {
    const blob = new Blob([codes?.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nimbus-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
    addToast("success", "Recovery codes downloaded");
  };

  return (
    <div>
      <div
        className={`rounded-xl border p-4 grid grid-cols-2 gap-x-4 gap-y-2 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
      >
        {codes?.map((c) => (
          <span
            key={c}
            className={`text-sm ${isDark ? "text-slate-300" : "text-slate-600"}`}
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {c}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-3">
        <button
          onClick={copyAll}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
            isDark
              ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Copy size={13} /> Copy all
        </button>
        <button
          onClick={download}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
            isDark
              ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Download size={13} /> Download
        </button>
      </div>
    </div>
  );
}

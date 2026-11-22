import useTheme from "@/common/hooks/useTheme";
import { X } from "lucide-react";
import { useState } from "react";

interface Props {
  values: Array<string>;
  onChange: (values: Array<string>) => void;
  placeholder: string;
  validate?: (v: string) => boolean;
}

function TagInput({
  values,
  onChange,
  placeholder = "Add and press Enter...",
  validate,
}: Props) {
  const { isDark } = useTheme();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  const commit = () => {
    const v = draft.trim().replace(/,$/, "");
    if (!v) return;
    if (validate && !validate(v)) {
      setError("That doesn't look right.");
      return;
    }
    if (values.includes(v)) {
      setError("Already added.");
      return;
    }
    onChange([...values, v]);
    setDraft("");
    setError("");
  };

  return (
    <div>
      <div
        className={`flex flex-wrap items-center gap-1.5 w-full min-h-[46px] px-2.5 py-2 rounded-xl border text-sm focus-within:ring-2 focus-within:ring-violet-500/40 focus-within:border-violet-400/40 transition-all ${
          isDark
            ? "bg-white/5 border-white/10"
            : "bg-slate-900/[0.03] border-slate-200"
        }`}
      >
        {values.map((v) => (
          <span
            key={v}
            className={`flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-lg text-xs font-medium ${
              isDark
                ? "bg-violet-500/15 text-violet-300 border border-violet-500/20"
                : "bg-violet-50 text-violet-600 border border-violet-200"
            }`}
          >
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              className="opacity-70 hover:opacity-100"
            >
              <X size={11} />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              commit();
            } else if (e.key === "Backspace" && !draft && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={commit}
          placeholder={values.length ? "" : placeholder}
          className={`flex-1 min-w-[120px] bg-transparent focus:outline-none py-0.5 ${isDark ? "text-slate-200 placeholder:text-slate-500" : "text-slate-700 placeholder:text-slate-400"}`}
        />
      </div>
      {error && <p className="text-xs text-rose-400 mt-1.5">{error}</p>}
    </div>
  );
}

export default TagInput;

import useTheme from "@/common/hooks/useTheme";
import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";

interface Props {
  onChange: Dispatch<SetStateAction<string>>;
  value: string | number;
  length?: number;
  autoFocus?: true;
}

export default function OtpInput({
  length = 6,
  value,
  onChange,
  autoFocus = true,
}: Props) {
  const { isDark } = useTheme();
  const refs = useRef([]);

  useEffect(() => {
    if (autoFocus) (refs.current[0] as HTMLElement)?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setDigit = (i, v) => {
    if (!/^[0-9]?$/.test(v)) return;
    const arr = (value as string)?.split("");
    arr[i] = v;
    const next = arr.join("").slice(0, length).padEnd(0, "");
    onChange(next.slice(0, length));
    if (v && i < length - 1) (refs.current[i + 1] as HTMLElement)?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !value[i] && i > 0) {
      (refs.current[i - 1] as HTMLElement)?.focus();
    }
  };

  const handlePaste = (e) => {
    const text = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, length);
    if (text) {
      onChange(text.padEnd(value.length, ""));
      onChange(text);
      const idx = Math.min(text.length, length - 1);
      (refs.current[idx] as HTMLElement)?.focus();
    }
    e.preventDefault();
  };

  return (
    <div className="flex gap-2 sm:gap-2.5" onPaste={handlePaste}>
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={value[i] || ""}
          onChange={(e) => setDigit(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          inputMode="numeric"
          maxLength={1}
          className={`w-10 h-12 sm:w-12 sm:h-14 text-center text-lg font-semibold rounded-xl border focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-400/40 transition-all ${
            isDark
              ? "bg-white/5 border-white/10 text-slate-100"
              : "bg-slate-900/[0.03] border-slate-200 text-slate-800"
          }`}
          style={{ fontFamily: "var(--font-mono)" }}
        />
      ))}
    </div>
  );
}

import useTheme from "@/common/hooks/useTheme";

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description: string;
}

function Toggle({ checked, onChange, label, description }: Props) {
  const { isDark } = useTheme();
  return (
    <label className="flex items-center justify-between gap-4 py-2.5 cursor-pointer select-none">
      <div className="min-w-0">
        <p
          className={`text-sm text-start font-medium ${isDark ? "text-slate-200" : "text-slate-800"}`}
        >
          {label}
        </p>
        {description && (
          <p
            className={`text-xs mt-0.5 ${isDark ? "text-slate-500" : "text-slate-400"}`}
          >
            {description}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full shrink-0 transition-colors duration-200 ${
          checked
            ? "bg-(--brand-primary) hover:bg-(--brand-primary-hover)"
            : isDark
              ? "bg-white/10"
              : "bg-slate-200"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </label>
  );
}
export default Toggle;

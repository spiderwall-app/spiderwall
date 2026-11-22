import useTheme from "@/common/hooks/useTheme";
import Modal from "./Modal";

interface Props {
  open: boolean;
  onClose: () => void;
}

function KeyboardShortcutsModal({ open, onClose }: Props) {
  const { isDark } = useTheme();
  const shortcuts = [
    { keys: ["⌘", "K"], label: "Open quick actions" },
    { keys: ["/"], label: "Focus search" },
    { keys: ["G", "then", "O"], label: "Go to overview" },
    { keys: ["G", "then", "S"], label: "Go to settings" },
    { keys: ["?"], label: "Show keyboard shortcuts" },
    { keys: ["Esc"], label: "Close dialog or panel" },
  ];
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Keyboard shortcuts"
      subtitle="Move around the dashboard without touching your mouse."
    >
      <div className="space-y-1">
        {shortcuts.map((s, i) => (
          <div
            key={i}
            className={`flex items-center justify-between py-2.5 ${i !== shortcuts.length - 1 ? `border-b ${isDark ? "border-white/5" : "border-slate-100"}` : ""}`}
          >
            <span
              className={`text-sm ${isDark ? "text-slate-300" : "text-slate-600"}`}
            >
              {s.label}
            </span>
            <span className="flex items-center gap-1">
              {s.keys.map((k, j) =>
                k === "then" ? (
                  <span
                    key={j}
                    className={`text-[10px] px-0.5 ${isDark ? "text-slate-600" : "text-slate-400"}`}
                  >
                    then
                  </span>
                ) : (
                  <kbd
                    key={j}
                    className={`min-w-[22px] text-center text-[11px] font-medium px-1.5 py-1 rounded-md border ${
                      isDark
                        ? "border-white/10 bg-white/5 text-slate-300"
                        : "border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    {k}
                  </kbd>
                ),
              )}
            </span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export default KeyboardShortcutsModal;

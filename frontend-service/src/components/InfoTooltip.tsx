import useTheme from "@/common/hooks/useTheme";
import { useRef, useState, type ReactElement, type ReactNode } from "react";
import ReactDOM from "react-dom";

interface Props {
  label: string;
  children: ReactElement | ReactElement[] | ReactNode;
  side?: string;
  className?: string;
}

function InfoTooltip({
  label,
  children,
  side = "top",
  className = "inline-flex",
}: Props) {
  const { isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState({
    zIndex: 0,
  });
  const triggerRef = useRef(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = (triggerRef.current as HTMLElement).getBoundingClientRect();
    const style =
      side === "right"
        ? {
            position: "fixed",
            top: rect.top + rect.height / 2,
            left: rect.right + 8,
            transform: "translateY(-50%)",
          }
        : {
            position: "fixed",
            top: rect.top - 8,
            left: rect.left + rect.width / 2,
            transform: "translate(-50%, -100%)",
          };
    setStyle({ ...style, zIndex: 9999 });
  };

  return (
    <span
      ref={triggerRef}
      className={className}
      onMouseEnter={() => {
        updatePosition();
        setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
      {open &&
        style &&
        ReactDOM.createPortal(
          <div
            style={style}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shadow-xl animate-[fadeIn_0.12s_ease] ${
              isDark
                ? "bg-slate-800 text-slate-100 border border-white/10"
                : "bg-slate-900 text-white"
            }`}
          >
            {label}
          </div>,
          document.body,
        )}
    </span>
  );
}

export default InfoTooltip;

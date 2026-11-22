import useTheme from "@/common/hooks/useTheme";
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import ReactDOM from "react-dom";

interface Props {
  trigger: (open: boolean) => ReactNode;
  children:
    | ((close: any) => ReactElement[] | ReactElement | ReactNode)
    | ReactElement
    | ReactElement[]
    | ReactNode;
  align?: string;
  width?: string;
}

function Dropdown({
  trigger,
  children,
  align = "right",
  width = "w-56",
}: Props) {
  const { isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<{}>();
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  const updatePosition = () => {
    if (!triggerRef.current || !panelRef.current) return;
    const rect = (triggerRef.current as HTMLElement).getBoundingClientRect();
    let top = rect.top;
    const windowHeight = window.innerHeight;
    const objectHeight = (triggerRef?.current as HTMLElement)?.clientHeight;
    const contenntSize = (panelRef?.current as HTMLElement)?.clientHeight;
    const space = windowHeight - (top + objectHeight);

    if (space < contenntSize) {
      top -= contenntSize + 20;
    } else {
      top += 40;
    }
    setStyle({
      position: "fixed",
      top: top,
      ...(align === "right"
        ? { right: Math.max(8, window.innerWidth - rect.right) }
        : { left: rect.left - 10 }),
      zIndex: 9999,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onReposition = () => updatePosition();
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);

    return () => {
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const onClick = (e: Event) => {
      const inTrigger =
        triggerRef.current &&
        (triggerRef.current as HTMLElement).contains(e?.target as HTMLElement);
      const inPanel =
        panelRef.current &&
        (panelRef.current as HTMLElement).contains(e?.target as HTMLElement);
      if (!inTrigger && !inPanel) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <>
      <div ref={triggerRef} onClick={() => setOpen((o) => !o)}>
        {trigger(open)}
      </div>
      {open &&
        ReactDOM.createPortal(
          <div
            ref={panelRef}
            style={style}
            className={`${width} rounded-xl border backdrop-blur-xl shadow-2xl py-1.5 animate-[dropIn_0.15s_ease] ${
              isDark
                ? "border-white/10 bg-slate-900/95 shadow-black/50"
                : "border-slate-200 bg-white/98 shadow-slate-400/20"
            }`}
          >
            {typeof children === "function"
              ? children(() => setOpen(false))
              : children}
          </div>,
          document.body,
        )}
    </>
  );
}

export default Dropdown;

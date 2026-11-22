import { useEffect, useState, type ReactNode } from "react";
import Header from "@/layouts/Header";
import useTheme from "@/common/hooks/useTheme";
import SectionTabs from "@/layouts/SectionTabs";
import SideBar from "@/layouts/SideBar";

export default function MainLayout({ children }: { children: ReactNode }) {
  const { isDark } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    if (!mobileOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [mobileOpen]);
  return (
    <div
      className={`workspace-shell ${isDark ? "workspace-dark" : ""} ${collapsed ? "workspace-collapsed" : ""}`}
    >
      <a className="skip-link" href="#workspace-content">
        Skip to content
      </a>
      {mobileOpen && (
        <button
          type="button"
          className="workspace-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <SideBar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onCollapse={() => setCollapsed((value) => !value)}
      />
      <div className="workspace-body">
        <Header mobileOpen={mobileOpen} onOpen={() => setMobileOpen(true)} />
        <main
          id="workspace-content"
          tabIndex={-1}
          className="workspace-content space-y-6"
        >
          <SectionTabs />
          {children}
        </main>
      </div>
    </div>
  );
}

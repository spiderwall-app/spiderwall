import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@/common/context/ThemeContext";
import { ToastProvider } from "@/common/context/ToastContext";
import { Suspense } from "react";
import Loader from "@/components/Loader";
import routes from "@/routes";

import { Toaster } from "react-hot-toast";
import NotFOund from "./pages/404/NotFOund";

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              fontFamily: "var(--font-body)",
              background: "var(--surface)",
              color: "var(--ink)",
              border: "1px solid var(--line)",
            },
          }}
        />
        <Suspense fallback={<Loader />}>
          <BrowserRouter>
            <Routes>
              {routes.map((r) => {
                const Element = r.element;

                let element = <Element />;

                if (r.middlwarers?.length) {
                  element = r.middlwarers.reduceRight(
                    (children, Middleware) => (
                      <Middleware requiredRole={r.guard || null}>
                        {children}
                      </Middleware>
                    ),
                    element,
                  );
                }

                return (
                  <Route
                    key={r.path}
                    path={r.path}
                    element={element}
                    index={r.index}
                  />
                );
              })}

              <Route path="*" element={<NotFOund />} />
            </Routes>
          </BrowserRouter>
        </Suspense>
      </ToastProvider>
    </ThemeProvider>
  );
}

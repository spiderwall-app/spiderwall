import { Suspense } from "react";
import type { JSX } from "react/jsx-runtime";
import { Spinner } from "./Spinner";
import MainLayout from "@/layouts/MainLayout";

interface Props {
  children: React.ReactNode | JSX.Element | JSX.Element[];
  type?: "page" | "component" | "subPage";
}

export function Fallback({ children, type = "page" }: Props) {
  return (
    <Suspense
      fallback={
        type === "page" || type === "component" ? (
          <MainLayout>
            <div className="w-full h-full flex items-center justify-center">
              <Spinner />
            </div>
          </MainLayout>
        ) : (
          <Spinner />
        )
      }
    >
      <MainLayout>{children}</MainLayout>
    </Suspense>
  );
}

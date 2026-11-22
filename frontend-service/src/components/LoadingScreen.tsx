import { Spinner } from "./Spinner";

export function LoadingScreen() {
  return (
    <div className="flex items-center justify-center h-screen">
      <Spinner variant="dark" />
    </div>
  );
}

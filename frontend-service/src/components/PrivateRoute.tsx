import { useAuthenticated } from "@/common/hooks/useAuthenticated";
import { Fallback } from "./Fallback";
import { Navigate } from "react-router-dom";
import { LoadingScreen } from "./LoadingScreen";

export default function PrivateRoute({
  requiredRole,
  children,
}: {
  children: React.ReactNode;
  requiredRole: null | string;
}) {
  const { authenticated, loading, user } = useAuthenticated();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }
  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/404" replace />;
  }

  return <Fallback type="page">{children}</Fallback>;
}

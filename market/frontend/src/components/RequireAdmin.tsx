import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth";

export default function RequireAdmin() {
  const { user } = useAuth();
  if (!user?.is_admin || user.impersonated_by) return <Navigate to="/" replace />;
  return <Outlet />;
}

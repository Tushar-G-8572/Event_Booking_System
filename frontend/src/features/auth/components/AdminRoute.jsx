import { Navigate, Outlet } from "react-router";
import Loader from "../../../shared/components/Loader.jsx";
import useAuth from "../hooks/useAuth.js";

export default function AdminRoute() {
  const { isChecking, isAuthenticated, user } = useAuth();
  if (isChecking) return <Loader label="Checking session..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== "admin") return <Navigate to="/" replace />;
  return <Outlet />;
}

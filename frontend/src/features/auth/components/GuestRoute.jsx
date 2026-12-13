import { Navigate, Outlet } from "react-router";
import Loader from "../../../shared/components/Loader.jsx";
import useAuth from "../hooks/useAuth.js";

export default function GuestRoute() {
  const { isChecking, isAuthenticated } = useAuth();

  if (isChecking) {
    return <Loader label="Checking session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

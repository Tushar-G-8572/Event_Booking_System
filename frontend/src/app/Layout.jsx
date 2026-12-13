import { Outlet } from "react-router";
import useAuth from "../features/auth/hooks/useAuth.js";
import Navbar from "../shared/components/Navbar.jsx";

export default function Layout() {
  const { user, logout, isSubmitting } = useAuth();

  return (
    <div className="min-h-screen bg-page text-ink">
      <Navbar user={user} onLogout={logout} isLoggingOut={isSubmitting} />
      <main className="mx-auto max-w-[1120px] px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}

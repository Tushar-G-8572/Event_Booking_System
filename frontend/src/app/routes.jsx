import { Navigate, Route, Routes } from "react-router";
import GuestRoute from "../features/auth/components/GuestRoute.jsx";
import ProtectedRoute from "../features/auth/components/ProtectedRoute.jsx";
import LoginPage from "../features/auth/pages/LoginPage.jsx";
import RegisterPage from "../features/auth/pages/RegisterPage.jsx";
import MyBookingsPage from "../features/booking/pages/MyBookingsPage.jsx";
import EventsPage from "../features/event/pages/EventsPage.jsx";
import Layout from "./Layout.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<EventsPage />} />
          <Route path="/my-bookings" element={<MyBookingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

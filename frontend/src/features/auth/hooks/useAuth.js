import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  clearAuthError,
  hydrateAuth,
  login,
  logout,
  register,
} from "../auth.slice.js";

export default function useAuth() {
  const dispatch = useDispatch();
  const { user, status, error, isSubmitting, token } = useSelector(
    (state) => state.auth
  );

  const handleLogin = useCallback(
    (credentials) => dispatch(login(credentials)),
    [dispatch]
  );

  const handleRegister = useCallback(
    (details) => dispatch(register(details)),
    [dispatch]
  );

  const handleLogout = useCallback(() => dispatch(logout()), [dispatch]);

  const handleHydrate = useCallback(
    () => dispatch(hydrateAuth()),
    [dispatch]
  );

  const handleClearError = useCallback(
    () => dispatch(clearAuthError()),
    [dispatch]
  );

  return {
    user,
    status,
    error,
    isSubmitting,
    token,
    isChecking: status === "checking",
    isAuthenticated: status === "authenticated",
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    hydrate: handleHydrate,
    clearError: handleClearError,
  };
}

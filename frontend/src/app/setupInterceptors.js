import { loggedOut } from "../features/auth/auth.slice.js";
import http from "../shared/api/http.js";

export function setupInterceptors(store) {
  const interceptorId = http.interceptors.response.use(
    (response) => response,
    (error) => {
      const requestUrl = error?.config?.url || "";
      const isLoginRequest = requestUrl.includes("/auth/login");

      if (error?.response?.status === 401 && !isLoginRequest) {
        store.dispatch(loggedOut());
      }

      return Promise.reject(error);
    }
  );

  return () => http.interceptors.response.eject(interceptorId);
}

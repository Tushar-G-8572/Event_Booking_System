import { useEffect } from "react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router";
import useAuth from "../features/auth/hooks/useAuth.js";
import AppRoutes from "./routes.jsx";
import { store } from "./store.js";
import Button from "../shared/components/Button.jsx";
import ErrorMessage from "../shared/components/ErrorMessage.jsx";

function AuthHydrator({ children }) {
  const { hydrate, status, error } = useAuth();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (status === "recovery") {
    return (
      <main className="mx-auto flex min-h-screen max-w-[440px] items-center px-4">
        <section className="w-full rounded-2xl border border-line bg-surface p-8">
          <h1 className="font-display text-2xl font-bold text-ink">
            Session restore failed
          </h1>
          <div className="mt-4">
            <ErrorMessage message={error} />
          </div>
          <Button className="mt-4 w-full" onClick={() => hydrate()}>
            Retry
          </Button>
        </section>
      </main>
    );
  }

  return children;
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <AuthHydrator>
          <AppRoutes />
        </AuthHydrator>
      </BrowserRouter>
    </Provider>
  );
}

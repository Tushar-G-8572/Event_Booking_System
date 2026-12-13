import { useEffect } from "react";
import RegisterForm from "../components/RegisterForm.jsx";
import useAuth from "../hooks/useAuth.js";

export default function RegisterPage() {
  const { register, error, isSubmitting, clearError } = useAuth();

  useEffect(() => {
    document.title = "Register | TicketBox";
    return () => clearError();
  }, [clearError]);

  return (
    <section className="mx-auto mt-10 max-w-[440px] rounded-2xl border border-line bg-surface p-8">
      <h1 className="font-display text-2xl font-bold text-ink">
        Create an account
      </h1>
      <p className="mt-1.5 mb-6 text-sm text-muted">
        Sign up to book tickets and manage your upcoming events.
      </p>
      <RegisterForm
        onSubmit={register}
        error={error}
        isSubmitting={isSubmitting}
        onClearError={clearError}
      />
    </section>
  );
}

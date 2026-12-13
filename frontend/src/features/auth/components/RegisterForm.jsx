import { useState } from "react";
import { Link } from "react-router";
import Button from "../../../shared/components/Button.jsx";
import ErrorMessage from "../../../shared/components/ErrorMessage.jsx";
import Input from "../../../shared/components/Input.jsx";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterForm({
  onSubmit,
  error,
  isSubmitting = false,
  onClearError,
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleFieldChange = (setter, key) => (event) => {
    setter(event.target.value);
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (error && onClearError) {
      onClearError();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = "Name must be at least 2 characters";
    } else if (trimmedName.length > 50) {
      nextErrors.name = "Name must be at most 50 characters";
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Valid email is required";
    }

    if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    onSubmit({ name: trimmedName, email: trimmedEmail, password });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <ErrorMessage message={error} />

      <Input
        label="Name"
        name="name"
        type="text"
        autoComplete="name"
        placeholder="Aarav Sharma"
        value={name}
        onChange={handleFieldChange(setName, "name")}
        error={fieldErrors.name}
      />

      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={handleFieldChange(setEmail, "email")}
        error={fieldErrors.email}
      />

      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        value={password}
        onChange={handleFieldChange(setPassword, "password")}
        error={fieldErrors.password}
      />

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Creating account..." : "Create account"}
      </Button>

      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-medium text-primary hover:text-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}

const VARIANT_CLASSES = {
  primary:
    "bg-primary text-white hover:bg-primary-dark border border-transparent",
  secondary: "bg-surface text-ink border border-line hover:bg-page",
  danger: "bg-surface text-danger border border-danger hover:bg-danger-soft",
};

export default function Button({
  type = "button",
  variant = "primary",
  disabled = false,
  className = "",
  children,
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

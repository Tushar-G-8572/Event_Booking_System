export default function EmptyState({ title, description, action = null }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center">
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      {description ? (
        <p className="mt-1.5 text-sm text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

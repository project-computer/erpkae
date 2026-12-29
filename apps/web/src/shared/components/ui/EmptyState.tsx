export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className="grid justify-items-center gap-1 rounded-container border border-dashed border-line px-3 py-7 text-center text-sub">
      <p className="text-small font-medium text-ink">{title}</p>
      {text && <p className="text-caption text-sub text-balance">{text}</p>}
    </div>
  );
}

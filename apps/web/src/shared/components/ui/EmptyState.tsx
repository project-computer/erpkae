export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className="py-1.5">
      <p className="text-small text-sub">{title}</p>
      {text && <p className="mt-0.5 text-caption text-sub">{text}</p>}
    </div>
  );
}

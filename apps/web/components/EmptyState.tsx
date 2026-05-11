interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  layout?: "block" | "inline";
}

export function EmptyState({ icon, title, description, action, layout = "block" }: EmptyStateProps) {
  return (
    <div className={`empty-state ${layout}`}>
      {icon && <div className="empty-state-icon">{icon}</div>}
      <strong>{title}</strong>
      {description && <span>{description}</span>}
      {action}
    </div>
  );
}

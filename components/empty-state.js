import Link from "next/link";

export default function EmptyState({ title, children, actionHref, actionLabel }) {
  return (
    <div className="empty-state">
      <div className="empty-mark" aria-hidden="true">CRA</div>
      <h3>{title}</h3>
      {children ? <div className="empty-copy">{children}</div> : null}
      {actionHref && actionLabel ? (
        <Link className="button button-outline button-small" href={actionHref}>
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

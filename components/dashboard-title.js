import Link from "next/link";

export default function DashboardTitle({ eyebrow, title, lead, actions }) {
  return (
    <div className="dashboard-title">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {lead ? <p className="dashboard-lead">{lead}</p> : null}
      </div>
      {actions ? <div className="dashboard-title-actions">{actions}</div> : null}
    </div>
  );
}

export function DashboardLink({ href, children, variant = "outline" }) {
  return (
    <Link className={`button button-${variant} button-small`} href={href}>
      {children}
    </Link>
  );
}

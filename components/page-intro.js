export default function PageIntro({ eyebrow, title, lead, children }) {
  return (
    <section className="page-intro">
      <div className="container page-intro-grid">
        <div>
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h1>{title}</h1>
          {lead ? <p className="page-lead">{lead}</p> : null}
        </div>
        {children ? <div className="page-intro-aside">{children}</div> : null}
      </div>
    </section>
  );
}

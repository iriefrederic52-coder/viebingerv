export default function Notice({ success, error }) {
  if (!success && !error) return null;
  return (
    <div className="notice-stack" aria-live="polite">
      {success ? (
        <div className="alert alert-success" role="status">
          <span className="alert-icon" aria-hidden="true">✓</span>
          <span>{success}</span>
        </div>
      ) : null}
      {error ? (
        <div className="alert alert-error" role="alert">
          <span className="alert-icon" aria-hidden="true">!</span>
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}

import { Link } from "react-router-dom";
import { AlertTriangle, Inbox, Lock, SearchX } from "lucide-react";

// Reusable "what's happening" screens: loading, empty, error, not allowed.

export function Loading({ label = "Loading..." }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

// A grey placeholder grid shown while listings are loading.
export function CardSkeletons({ count = 6 }) {
  return (
    <div className="grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="skeleton" style={{ aspectRatio: "4 / 3", borderRadius: "var(--radius)" }} />
          <div className="skeleton" style={{ height: 16, width: "70%", marginTop: 12 }} />
          <div className="skeleton" style={{ height: 14, width: "45%", marginTop: 8 }} />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, children, action, icon: Icon = Inbox }) {
  return (
    <div className="state">
      <Icon size={44} aria-hidden="true" />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function NoResults({ title, children, action }) {
  return <EmptyState title={title} action={action} icon={SearchX}>{children}</EmptyState>;
}

// Shows an API error. 401 / 403 / 404 get friendlier wording than a generic failure.
export function ErrorState({ error, onRetry }) {
  const status = error && error.status;
  let title = "Something went wrong";
  let Icon = AlertTriangle;
  if (status === 401) { title = "Please log in"; Icon = Lock; }
  else if (status === 403) { title = "You don't have access to this"; Icon = Lock; }
  else if (status === 404) { title = "We couldn't find that"; }

  return (
    <div className="state" role="alert">
      <Icon size={44} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{error ? error.message : "Please try again."}</p>
      <div className="row-gap" style={{ justifyContent: "center" }}>
        {status === 401 && <Link to="/login" className="btn btn-primary">Log in</Link>}
        {onRetry && status !== 401 && status !== 403 && status !== 404 && (
          <button type="button" className="btn btn-outline" onClick={onRetry}>Try again</button>
        )}
        <Link to="/" className="btn btn-ghost">Back to home</Link>
      </div>
    </div>
  );
}

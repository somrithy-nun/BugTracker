import { ShieldAlert } from 'lucide-react';

interface AccessDeniedProps {
  onBack: () => void;
  onLogout: () => void;
}

export function AccessDenied({ onBack, onLogout }: AccessDeniedProps) {
  return (
    <main className="status-page">
      <section className="status-panel">
        <ShieldAlert size={42} />
        <h1>Access Denied</h1>
        <p>You do not have permission to access this resource.</p>
        <div className="status-actions">
          <button className="primary" onClick={onBack}>Back to dashboard</button>
          <button className="secondary" onClick={onLogout}>Sign in as another user</button>
        </div>
      </section>
    </main>
  );
}

import { Bug, FolderKanban, LogOut, Plus, Ticket as TicketIcon } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { AccessDenied } from './AccessDenied';
import {
  AuthSession,
  configureApiInterceptors,
  createProject,
  createTicket,
  isApiError,
  listProjects,
  listTickets,
  login,
  Project,
  register,
  Ticket
} from './api';
import { ProtectedRoute } from './ProtectedRoute';
import { Toast, ToastMessage } from './Toast';

const sessionKey = 'bugtrack.session';

export default function App() {
  const [path, setPath] = useState(() => window.location.pathname);
  const [session, setSession] = useState<AuthSession | null>(() => {
    const value = localStorage.getItem(sessionKey);
    return value ? JSON.parse(value) : null;
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [loading, setLoading] = useState(false);

  const token = session?.accessToken;

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const navigate = useCallback((nextPath: string, replace = false) => {
    const state = {};
    if (replace) {
      window.history.replaceState(state, '', nextPath);
    } else {
      window.history.pushState(state, '', nextPath);
    }
    setPath(nextPath);
  }, []);

  const clearSession = useCallback(() => {
    setSession(null);
    setProjects([]);
    setTickets([]);
    localStorage.removeItem(sessionKey);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    navigate('/login');
  }, [clearSession, navigate]);

  const handleApiFailure = useCallback((nextError: unknown) => {
    if (isApiError(nextError) && [401, 403].includes(nextError.statusCode)) {
      return;
    }

    const message = nextError instanceof Error ? nextError.message : 'Something went wrong. Please try again.';
    setError(message);
    showToast(message, 'danger');
  }, [showToast]);

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    configureApiInterceptors({
      onUnauthorized: (apiError) => {
        clearSession();
        setError(null);
        showToast(apiError.message || 'Your session has expired. Please sign in again.', 'danger');
        navigate('/login', true);
      },
      onForbidden: (apiError) => {
        setError('Access Denied');
        showToast(apiError.message || 'Access Denied', 'danger');
        navigate('/403');
      }
    });
  }, [clearSession, navigate, showToast]);

  useEffect(() => {
    if (!token) {
      return;
    }

    setLoading(true);
    Promise.all([listProjects(token), listTickets(token)])
      .then(([nextProjects, nextTickets]) => {
        setProjects(nextProjects);
        setTickets(nextTickets);
        setError(null);
      })
      .catch(handleApiFailure)
      .finally(() => setLoading(false));
  }, [handleApiFailure, token]);

  function saveSession(nextSession: AuthSession) {
    setSession(nextSession);
    localStorage.setItem(sessionKey, JSON.stringify(nextSession));
    setError(null);
    navigate('/');
  }

  const openTickets = useMemo(() => tickets.filter((ticket) => ticket.status !== 'closed').length, [tickets]);

  if (path === '/403') {
    return (
      <>
        <AccessDenied onBack={() => navigate('/')} onLogout={logout} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  if (!session || path === '/login') {
    return (
      <>
        <AuthScreen onSession={saveSession} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <ProtectedRoute
      session={session}
      onUnauthorized={() => {
        showToast('Please sign in to continue.', 'danger');
        navigate('/login', true);
      }}
      onForbidden={() => {
        showToast('Access Denied', 'danger');
        navigate('/403', true);
      }}
    >
      <main className="shell">
        <header className="topbar">
          <div className="brand">
            <Bug size={28} />
            <div>
              <h1>BugTrack</h1>
              <span>{session.user.email} · {session.user.role}</span>
            </div>
          </div>
          <button className="icon-button" title="Sign out" onClick={logout}>
            <LogOut size={18} />
          </button>
        </header>

        {error && <div className="notice">{error}</div>}

        <section className="metrics">
          <Metric icon={<FolderKanban />} label="Projects" value={projects.length} />
          <Metric icon={<TicketIcon />} label="Tickets" value={tickets.length} />
          <Metric icon={<Bug />} label="Open work" value={openTickets} />
        </section>

        <section className="workbench">
          <ProjectPanel
            token={session.accessToken}
            projects={projects}
            onCreated={(project) => setProjects([project, ...projects])}
            onError={handleApiFailure}
          />
          <TicketPanel
            token={session.accessToken}
            projects={projects}
            tickets={tickets}
            loading={loading}
            onCreated={(ticket) => setTickets([ticket, ...tickets])}
            onError={handleApiFailure}
          />
        </section>
      </main>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </ProtectedRoute>
  );
}

function AuthScreen({ onSession }: { onSession: (session: AuthSession) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('password123');
  const [role, setRole] = useState('admin');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const session = mode === 'login' ? await login(email, password) : await register(email, password, role);
      onSession(session);
    } catch (nextError) {
      setError((nextError as Error).message);
    }
  }

  return (
    <main className="auth">
      <form className="auth-panel" onSubmit={submit}>
        <div className="brand auth-brand">
          <Bug size={30} />
          <div>
            <h1>BugTrack</h1>
            <span>Microservice issue tracking</span>
          </div>
        </div>
        <div className="tabs">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Login</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Register</button>
        </div>
        {error && <div className="notice">{error}</div>}
        <label>
          Email
          <input value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {mode === 'register' && (
          <label>
            Role
            <select value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="developer">Developer</option>
              <option value="viewer">Viewer</option>
            </select>
          </label>
        )}
        <button className="primary" type="submit">{mode === 'login' ? 'Login' : 'Create account'}</button>
      </form>
    </main>
  );
}

function Metric({ icon, label, value }: { icon: JSX.Element; label: string; value: number }) {
  return (
    <article className="metric">
      {icon}
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </article>
  );
}

function ProjectPanel({
  token,
  projects,
  onCreated,
  onError
}: {
  token: string;
  projects: Project[];
  onCreated: (project: Project) => void;
  onError: (error: unknown) => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }
    try {
      const project = await createProject(token, { name, description });
      onCreated(project);
      setName('');
      setDescription('');
    } catch (nextError) {
      onError(nextError);
    }
  }

  return (
    <section className="panel">
      <h2>Projects</h2>
      <form className="inline-form" onSubmit={submit}>
        <input placeholder="Project name" value={name} onChange={(event) => setName(event.target.value)} />
        <input placeholder="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
        <button className="icon-button" title="Create project">
          <Plus size={18} />
        </button>
      </form>
      <div className="list">
        {projects.map((project) => (
          <article className="row" key={project.id}>
            <strong>{project.name}</strong>
            <span>{project.description || 'No description'}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

function TicketPanel({
  token,
  projects,
  tickets,
  loading,
  onCreated,
  onError
}: {
  token: string;
  projects: Project[];
  tickets: Ticket[];
  loading: boolean;
  onCreated: (ticket: Ticket) => void;
  onError: (error: unknown) => void;
}) {
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');

  useEffect(() => {
    if (!projectId && projects[0]) {
      setProjectId(projects[0].id);
    }
  }, [projectId, projects]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!projectId || !title.trim() || !description.trim()) {
      return;
    }
    try {
      const ticket = await createTicket(token, { projectId, title, description, priority });
      onCreated(ticket);
      setTitle('');
      setDescription('');
    } catch (nextError) {
      onError(nextError);
    }
  }

  return (
    <section className="panel">
      <h2>Tickets</h2>
      <form className="ticket-form" onSubmit={submit}>
        <select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
          <option value="">Select project</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>{project.name}</option>
          ))}
        </select>
        <input placeholder="Ticket title" value={title} onChange={(event) => setTitle(event.target.value)} />
        <textarea placeholder="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
        <select value={priority} onChange={(event) => setPriority(event.target.value)}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <button className="primary">Create ticket</button>
      </form>
      <div className="list">
        {loading && <span className="muted">Loading tickets...</span>}
        {tickets.map((ticket) => (
          <article className="row ticket-row" key={ticket.id}>
            <div>
              <strong>{ticket.title}</strong>
              <span>{ticket.description}</span>
            </div>
            <span className={`badge ${ticket.priority}`}>{ticket.priority}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

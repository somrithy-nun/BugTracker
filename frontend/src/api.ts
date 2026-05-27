const API_URL = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly payload?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

interface AuthErrorHandlers {
  onUnauthorized?: (error: ApiError) => void;
  onForbidden?: (error: ApiError) => void;
}

let authErrorHandlers: AuthErrorHandlers = {};

export function configureApiInterceptors(handlers: AuthErrorHandlers) {
  authErrorHandlers = handlers;
}

export interface AuthSession {
  accessToken: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
}

async function request<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers
    }
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({ message: response.statusText }));
    const message = getErrorMessage(payload, response.status);
    const error = new ApiError(message, response.status, payload);

    if (response.status === 401) {
      authErrorHandlers.onUnauthorized?.(error);
    }

    if (response.status === 403) {
      authErrorHandlers.onForbidden?.(error);
    }

    throw error;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

function getErrorMessage(payload: unknown, statusCode: number) {
  if (payload && typeof payload === 'object' && 'message' in payload) {
    const message = (payload as { message?: string | string[] }).message;
    if (Array.isArray(message)) {
      return message.join(', ');
    }
    if (message) {
      return message;
    }
  }

  if (statusCode === 401) {
    return 'Your session has expired. Please sign in again.';
  }

  if (statusCode === 403) {
    return 'You do not have permission to access this resource';
  }

  return 'Something went wrong. Please try again.';
}

export function login(email: string, password: string) {
  return request<AuthSession>('/auth/login', undefined, {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

export function register(email: string, password: string, role: string) {
  return request<AuthSession>('/auth/register', undefined, {
    method: 'POST',
    body: JSON.stringify({ email, password, role })
  });
}

export function listProjects(token: string) {
  return request<Project[]>('/projects', token);
}

export function createProject(token: string, payload: Pick<Project, 'name' | 'description'>) {
  return request<Project>('/projects', token, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function listTickets(token: string) {
  return request<Ticket[]>('/tickets', token);
}

export function createTicket(token: string, payload: CreateTicketPayload) {
  return request<Ticket>('/tickets', token, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  projectId: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  reporterId: string;
  assigneeId?: string;
  createdAt: string;
}

export interface CreateTicketPayload {
  projectId: string;
  title: string;
  description: string;
  priority: string;
}

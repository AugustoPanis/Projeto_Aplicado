import type { SessionUser } from "../types";
import { api, clearSession, getToken } from "./api";

const TOKEN_KEY = "acs_token";
const SESSION_KEY = "acs_session";

export interface LoginResult {
  token: string;
  usuario: SessionUser;
}

interface AuthResponse {
  token: string;
  usuario: SessionUser;
  tokenApp?: string | null;
}

export async function login(
  identifier: string,
  password: string
): Promise<LoginResult> {
  const data = await api.post<AuthResponse>("/auth/login", {
    identifier,
    senha: password,
  });

  if (data.usuario.role !== "operador") {
    clearSession();
    throw new Error("Acesso restrito a administradores.");
  }

  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(SESSION_KEY, JSON.stringify(data.usuario));

  return { token: data.token, usuario: data.usuario };
}

export function logout(): void {
  clearSession();
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

export function getCurrentUser(): SessionUser | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

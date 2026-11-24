import type { User, UserInput } from "../types";
import { api } from "./api";

function sortUsers(users: User[]): User[] {
  const order = (u: User) => (u.role === "operador" ? 0 : 1);
  return [...users].sort((a, b) => {
    if (order(a) !== order(b)) return order(a) - order(b);
    return a.nome.localeCompare(b.nome, "pt-BR");
  });
}

export async function listUsers(): Promise<User[]> {
  const data = await api.get<User[]>("/clientes");
  return sortUsers(data);
}

export async function createUser(input: UserInput): Promise<User> {
  return api.post<User>("/clientes", input);
}

export async function updateUser(id: string, input: UserInput): Promise<User> {
  return api.put<User>(`/clientes/${id}`, input);
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete<void>(`/clientes/${id}`);
}

export async function getUser(id: string): Promise<User | null> {
  return api.get<User>(`/clientes/${id}`);
}

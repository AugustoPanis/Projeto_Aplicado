export type Role = "cliente" | "operador";
export type UserStatus = "ativo" | "inativo";
export type TestType = "speedtest" | "ping" | "traceroute" | "wifi";
export type TestStatus = "concluido" | "falha" | "em_andamento";

export interface User {
  id: string;
  nome: string;
  cpf: string;
  email: string;
  role: Role;
  status: UserStatus;
  tokenApp?: string;
  criadoEm: string;
  ultimoAcesso?: string;
  senha?: string;
}

export interface NetworkTest {
  id: string;
  userId: string | null;
  userName: string;
  tipo: TestType;
  status: TestStatus;
  download?: number;
  upload?: number;
  latencia?: number;
  data: string;
}

export interface SessionUser {
  id: string;
  nome: string;
  email: string;
  role: Role;
}

export interface DashboardStats {
  testesHoje: number;
  testesHojeVariacao: number;
  usuariosAtivos: number;
  totalUsuarios: number;
  taxaSucesso: number;
  latenciaMedia: number;
  onlinePercent: number;
  last24h: { label: string; value: number }[];
  porTipo: { tipo: TestType; total: number; cor: string }[];
  recentTests: NetworkTest[];
  semana: { label: string; value: number }[];
}

export interface UserInput {
  nome: string;
  cpf: string;
  email: string;
  role: Role;
  status: UserStatus;
  senha?: string;
}

import type { DashboardStats, DetailedNetworkTest, NetworkTest, TestType } from "../types";
import { api } from "./api";

export const testTypeLabels: Record<TestType, string> = {
  speedtest: "Speed test",
  ping: "Ping",
  traceroute: "Traceroute",
  wifi: "Varredura Wi-Fi",
};

export const testTypeColors: Record<TestType, string> = {
  speedtest: "#2ee6a0",
  ping: "#39a2f7",
  traceroute: "#a855f7",
  wifi: "#f5b942",
};

export async function getDashboardStats(): Promise<DashboardStats> {
  return api.get<DashboardStats>("/dashboard/resumo");
}

export async function listTests(): Promise<NetworkTest[]> {
  return api.get<NetworkTest[]>("/testes");
}

export async function listTestsByClient(clientId: string): Promise<DetailedNetworkTest[]> {
  return api.get<DetailedNetworkTest[]>(`/testes/cliente/${encodeURIComponent(clientId)}`);
}

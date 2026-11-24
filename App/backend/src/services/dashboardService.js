const HttpError = require("../utils/HttpError");
const ClienteRepository = require("../repositories/ClienteRepository");
const TesteRepository = require("../repositories/TesteRepository");
const { testeToDTO } = require("../utils/dto");

const CORES = {
  speedtest: "#2ee6a0",
  ping: "#39a2f7",
  traceroute: "#a855f7",
  wifi: "#f5b942",
};

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const isSameDay = (a, b) =>
  a.getDate() === b.getDate() &&
  a.getMonth() === b.getMonth() &&
  a.getFullYear() === b.getFullYear();

async function getResumo() {
  const now = new Date();
  const today = startOfDay(now);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const weekStart = new Date(today);
  weekStart.setDate(weekStart.getDate() - 6);

  const [totalUsuarios, usuariosAtivos, testesPeriodo, recentes] = await Promise.all([
    ClienteRepository.count({ role: "cliente" }),
    ClienteRepository.count({ role: "cliente", status: "ativo" }),
    TesteRepository.findSince(weekStart),
    TesteRepository.findRecent(6),
  ]);

  const testes = testesPeriodo.map(testeToDTO);
  const hoje = testes.filter((t) => isSameDay(new Date(t.data), now));
  const ontem = testes.filter((t) => isSameDay(new Date(t.data), yesterday));

  const finalizados = testes.filter((t) => t.status !== "em_andamento");
  const concluidos = testes.filter((t) => t.status === "concluido");
  const taxaSucesso = finalizados.length
    ? (concluidos.length / finalizados.length) * 100
    : 0;

  const latencias = testes
    .map((t) => t.latencia)
    .filter((v) => typeof v === "number");
  const latenciaMedia = latencias.length
    ? latencias.reduce((acc, v) => acc + v, 0) / latencias.length
    : 0;

  const last24h = [];
  for (let i = 23; i >= 0; i--) {
    const bucketEnd = new Date(now.getTime() - i * 3600000);
    const bucketStart = new Date(bucketEnd.getTime() - 3600000);
    const value = testes.filter((t) => {
      const d = new Date(t.data);
      return d >= bucketStart && d <= bucketEnd;
    }).length;
    last24h.push({
      label: `${String(bucketEnd.getHours()).padStart(2, "0")}h`,
      value,
    });
  }

  const semana = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    semana.push({
      label: SEMANA[day.getDay()],
      value: testes.filter((t) => isSameDay(new Date(t.data), day)).length,
    });
  }

  const tipos = ["speedtest", "ping", "traceroute", "wifi"];
  const porTipo = tipos.map((tipo) => ({
    tipo,
    total: testes.filter((t) => t.tipo === tipo).length,
    cor: CORES[tipo],
  }));

  const variacao = ontem.length
    ? ((hoje.length - ontem.length) / ontem.length) * 100
    : 0;

  return {
    testesHoje: hoje.length,
    testesHojeVariacao: variacao,
    usuariosAtivos,
    totalUsuarios,
    taxaSucesso,
    latenciaMedia,
    onlinePercent: totalUsuarios ? (usuariosAtivos / totalUsuarios) * 100 : 0,
    last24h,
    porTipo,
    recentTests: recentes.map(testeToDTO),
    semana,
  };
}

module.exports = { getResumo };

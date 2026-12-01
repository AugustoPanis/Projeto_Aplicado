const HttpError = require("../utils/HttpError");
const { testeToDTO, testeDetalhadoToDTO } = require("../utils/dto");
const TesteRepository = require("../repositories/TesteRepository");
const ClienteRepository = require("../repositories/ClienteRepository");

const TIPOS = ["speedtest", "ping", "traceroute", "wifi"];
const STATUS = ["concluido", "falha", "em_andamento"];

const toNumber = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(String(value).replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

const toDate = (value) => {
  if (!value) return new Date();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
};

function normalizarPayload(dados, cliente) {
  const tipo = String(dados?.tipo || dados?.type || "").toLowerCase();
  if (!TIPOS.includes(tipo)) {
    throw new HttpError(400, `Tipo de teste inválido. Use: ${TIPOS.join(", ")}.`);
  }

  let status = String(dados?.status || "concluido").toLowerCase();
  if (!STATUS.includes(status)) {
    throw new HttpError(400, `Status inválido. Use: ${STATUS.join(", ")}.`);
  }

  const download = toNumber(
    dados?.download ?? dados?.downloadMbps ?? dados?.download_mbps
  );
  const upload = toNumber(dados?.upload ?? dados?.uploadMbps ?? dados?.upload_mbps);
  const latencia = toNumber(
    dados?.latencia ?? dados?.latency ?? dados?.latenciaMs ?? dados?.latencyMs
  );

  const extras = {
    perdaPacotes: toNumber(
      dados?.perdaPacotes ?? dados?.packetLoss ?? dados?.perda_pacotes
    ),
    jitter: toNumber(dados?.jitter),
    servidor: dados?.servidor ?? dados?.server ?? null,
    ipPublico: dados?.ipPublico ?? dados?.ip_publico ?? dados?.ip ?? null,
    dispositivo: dados?.dispositivo ?? dados?.device ?? null,
  };

  const detalhes = dados?.detalhes ?? dados?.details ?? null;

  return {
    cliente: cliente._id,
    clienteNome: cliente.nome,
    tipo,
    status,
    download,
    upload,
    latencia,
    perdaPacotes: extras.perdaPacotes,
    jitter: extras.jitter,
    servidor: extras.servidor,
    ipPublico: extras.ipPublico,
    dispositivo: extras.dispositivo,
    detalhes,
    data: toDate(dados?.data ?? dados?.executadoEm ?? dados?.timestamp),
  };
}

async function criar(cliente, dados) {
  const payload = normalizarPayload(dados, cliente);
  const teste = await TesteRepository.create(payload);
  return testeToDTO(teste);
}

async function listar(filtros = {}) {
  const filter = {};

  if (filtros.clienteId) filter.cliente = filtros.clienteId;
  if (filtros.tipo && TIPOS.includes(filtros.tipo)) filter.tipo = filtros.tipo;
  if (filtros.status && STATUS.includes(filtros.status)) filter.status = filtros.status;

  const testes = await TesteRepository.findAll(filter);
  return testes.map(testeToDTO);
}

async function listarRecentes(limit = 6) {
  const testes = await TesteRepository.findRecent(limit);
  return testes.map(testeToDTO);
}

async function listarDesde(data) {
  const testes = await TesteRepository.findSince(data);
  return testes.map(testeToDTO);
}

async function buscarPorCliente(cpfOuId) {
  const cliente = await ClienteRepository.getById(cpfOuId);
  if (!cliente) throw new HttpError(404, "Usuário não encontrado.");
  const testes = await TesteRepository.findAll({ cliente: cliente._id });
  return testes.map(testeDetalhadoToDTO);
}

module.exports = {
  criar,
  listar,
  listarRecentes,
  listarDesde,
  buscarPorCliente,
  TIPOS,
  STATUS,
};

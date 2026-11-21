const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const HttpError = require("../utils/HttpError");
const { clienteToDTO } = require("../utils/dto");
const ClienteRepository = require("../repositories/ClienteRepository");
const wsHub = require("../ws/hub");

const onlyDigits = (value) => String(value || "").replace(/\D/g, "");
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function validarDados(dados) {
  const nome = String(dados?.nome || "").trim();
  const email = String(dados?.email || "").trim().toLowerCase();
  const cpf = onlyDigits(dados?.cpf);

  if (!nome) throw new HttpError(400, "Informe o nome do usuário.");
  if (cpf.length !== 11) throw new HttpError(400, "O CPF deve conter 11 dígitos.");
  if (!isEmail(email)) throw new HttpError(400, "Informe um e-mail válido.");
  if (dados.role && !["cliente", "operador"].includes(dados.role)) {
    throw new HttpError(400, "Perfil de acesso inválido.");
  }
  if (dados.status && !["ativo", "inativo"].includes(dados.status)) {
    throw new HttpError(400, "Status inválido.");
  }

  return { nome, email, cpf };
}

async function validarUnicidade(email, cpf, id = null) {
  const existentePorCpf = await ClienteRepository.findByCpf(cpf);
  if (existentePorCpf && existentePorCpf._id.toString() !== id) {
    throw new HttpError(409, "Já existe um usuário com este CPF.");
  }

  const existentePorEmail = await ClienteRepository.findByEmail(email);
  if (existentePorEmail && existentePorEmail._id.toString() !== id) {
    throw new HttpError(409, "Já existe um usuário com este e-mail.");
  }
}

async function getAll() {
  const clientes = await ClienteRepository.getAll();
  return clientes
    .map(clienteToDTO)
    .sort((a, b) => {
      const ordem = (u) => (u.role === "operador" ? 0 : 1);
      if (ordem(a) !== ordem(b)) return ordem(a) - ordem(b);
      return a.nome.localeCompare(b.nome, "pt-BR");
    });
}

async function getById(id) {
  const cliente = await ClienteRepository.getById(id);
  if (!cliente) throw new HttpError(404, "Usuário não encontrado.");
  return clienteToDTO(cliente);
}

async function criar(dados) {
  const { nome, email, cpf } = validarDados(dados);
  await validarUnicidade(email, cpf);

  const role = dados.role === "operador" ? "operador" : "cliente";
  const payload = {
    nome,
    email,
    cpf,
    role,
    status: dados.status === "inativo" ? "inativo" : "ativo",
  };

  if (role === "operador") {
    if (!dados.senha) {
      throw new HttpError(400, "Senha é obrigatória para administradores.");
    }
    if (String(dados.senha).length < 6) {
      throw new HttpError(400, "A senha deve ter ao menos 6 caracteres.");
    }
    payload.senha = await bcrypt.hash(String(dados.senha), 10);
  } else {
    payload.tokenApp = crypto.randomUUID();
  }

  const cliente = await ClienteRepository.create(payload);
  return clienteToDTO(cliente);
}

async function update(id, dados, requesterId = null) {
  const existente = await ClienteRepository.getById(id);
  if (!existente) throw new HttpError(404, "Usuário não encontrado.");

  if (requesterId && requesterId === id) {
    if ((dados.role && dados.role !== "operador") || dados.status === "inativo") {
      throw new HttpError(400, "Você não pode alterar seu próprio acesso administrativo.");
    }
  }

  const { nome, email, cpf } = validarDados(dados);
  await validarUnicidade(email, cpf, id);

  const role = dados.role === "operador" ? "operador" : "cliente";
  const payload = {
    nome,
    email,
    cpf,
    role,
    status: dados.status === "inativo" ? "inativo" : "ativo",
  };

  if (role === "operador") {
    if (dados.senha) {
      if (String(dados.senha).length < 6) {
        throw new HttpError(400, "A senha deve ter ao menos 6 caracteres.");
      }
      payload.senha = await bcrypt.hash(String(dados.senha), 10);
    } else if (!existente.senha) {
      throw new HttpError(400, "Defina uma senha para este administrador.");
    }
    payload.tokenApp = undefined;
  } else {
    payload.senha = undefined;
    payload.tokenApp = existente.tokenApp || crypto.randomUUID();
  }

  const cliente = await ClienteRepository.update(id, payload);
  return clienteToDTO(cliente);
}

async function remover(id, requesterId = null) {
  if (requesterId && requesterId === id) {
    throw new HttpError(400, "Você não pode excluir a própria conta.");
  }

  const cliente = await ClienteRepository.deleteById(id);
  if (!cliente) throw new HttpError(404, "Usuário não encontrado.");
  return clienteToDTO(cliente);
}

async function testarConexao(id) {
  const cliente = await ClienteRepository.getById(id);
  if (!cliente) throw new HttpError(404, "Usuário não encontrado.");
  if (!cliente.tokenApp) {
    throw new HttpError(400, "Este usuário não possui app vinculado.");
  }

  const enviado = wsHub.send(cliente.tokenApp, {
    tipo: "teste",
    mensagem: "Conexão testada pelo admin!",
    data: new Date().toISOString(),
  });

  if (!enviado) {
    throw new HttpError(400, "App offline ou não conectado.");
  }

  return { enviado: true, online: true };
}

module.exports = { getAll, getById, criar, update, remover, testarConexao };

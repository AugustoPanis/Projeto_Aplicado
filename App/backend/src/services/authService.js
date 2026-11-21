const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const HttpError = require("../utils/HttpError");
const { clienteToDTO } = require("../utils/dto");
const ClienteRepository = require("../repositories/ClienteRepository");
const { jwtSecret, jwtExpiresIn } = require("../config/env");

const onlyDigits = (value) => String(value || "").replace(/\D/g, "");

async function login(identifier, senha) {
  const value = String(identifier || "").trim();
  if (!value) {
    throw new HttpError(400, "Informe o CPF ou e-mail.");
  }

  const digits = onlyDigits(value);
  const usuario =
    digits.length === 11
      ? await ClienteRepository.findByCpf(digits)
      : await ClienteRepository.findByEmail(value.toLowerCase());

  if (!usuario) {
    throw new HttpError(401, "Usuário não encontrado. Verifique o CPF ou e-mail.");
  }

  if (usuario.status !== "ativo") {
    throw new HttpError(403, "Este usuário está inativo. Contate o administrador.");
  }

  if (usuario.role === "operador") {
    if (!senha) {
      throw new HttpError(401, "Senha é obrigatória para administradores.");
    }
    if (!usuario.senha) {
      throw new HttpError(401, "Credenciais inválidas.");
    }
    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      throw new HttpError(401, "Senha incorreta. Tente novamente.");
    }
  }

  await ClienteRepository.touchLastAccess(usuario._id);

  const token = jwt.sign(
    { id: usuario._id.toString(), role: usuario.role },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );

  return {
    token,
    usuario: clienteToDTO(usuario),
    tokenApp: usuario.tokenApp || null,
  };
}

module.exports = { login };

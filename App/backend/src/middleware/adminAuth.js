const jwt = require("jsonwebtoken");
const HttpError = require("../utils/HttpError");
const ClienteRepository = require("../repositories/ClienteRepository");
const { jwtSecret } = require("../config/env");

async function adminAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      throw new HttpError(401, "Token não fornecido.");
    }

    let payload;
    try {
      payload = jwt.verify(token, jwtSecret);
    } catch {
      throw new HttpError(401, "Token inválido ou expirado.");
    }

    const usuario = await ClienteRepository.getById(payload.id);
    if (!usuario) {
      throw new HttpError(401, "Token inválido ou acesso revogado.");
    }
    if (usuario.status !== "ativo") {
      throw new HttpError(403, "Usuário inativo.");
    }
    if (usuario.role !== "operador") {
      throw new HttpError(403, "Acesso restrito a administradores.");
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = adminAuth;

const HttpError = require("../utils/HttpError");
const ClienteRepository = require("../repositories/ClienteRepository");

async function appAuth(req, res, next) {
  try {
    const header = req.headers.authorization || req.headers["x-token-app"] || "";
    const [scheme, token] = header.split(" ");

    const tokenApp =
      (scheme === "Bearer" ? token : null) || header.trim() || null;

    if (!tokenApp) {
      throw new HttpError(401, "Token do aplicativo não fornecido.");
    }

    const cliente = await ClienteRepository.findByTokenApp(tokenApp);
    if (!cliente) {
      throw new HttpError(401, "Token do aplicativo inválido.");
    }
    if (cliente.status !== "ativo") {
      throw new HttpError(403, "Usuário inativo.");
    }

    req.cliente = cliente;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = appAuth;

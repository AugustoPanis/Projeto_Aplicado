const HttpError = require("../utils/HttpError");

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err.name === "ValidationError" && err.errors) {
    const message = Object.values(err.errors)
      .map((item) => item.message)
      .join(", ");
    return res.status(400).json({ error: message || "Dados inválidos." });
  }

  if (err.code === 11000) {
    const campo = Object.keys(err.keyPattern || {})[0] || "registro";
    return res.status(409).json({ error: `Já existe um registro com esse ${campo}.` });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ error: "Identificador inválido." });
  }

  console.error("Erro interno:", err);
  return res.status(500).json({ error: "Erro interno no servidor." });
}

module.exports = errorHandler;

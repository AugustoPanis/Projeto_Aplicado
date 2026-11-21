const asyncHandler = require("../utils/asyncHandler");
const authService = require("../services/authService");

const login = asyncHandler(async (req, res) => {
  const { identifier, login: loginField, cpf, email, senha, password } = req.body || {};
  const resultado = await authService.login(
    identifier || loginField || cpf || email,
    senha || password
  );
  res.status(200).json(resultado);
});

module.exports = { login };

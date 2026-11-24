const asyncHandler = require("../utils/asyncHandler");
const testeService = require("../services/testeService");

const criar = asyncHandler(async (req, res) => {
  const teste = await testeService.criar(req.cliente, req.body);
  res.status(201).json(teste);
});

const listar = asyncHandler(async (req, res) => {
  const { tipo, status, clienteId } = req.query;
  res.json(await testeService.listar({ tipo, status, clienteId }));
});

const listarRecentes = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit) || 6;
  res.json(await testeService.listarRecentes(limit));
});

const listarPorCliente = asyncHandler(async (req, res) => {
  res.json(await testeService.buscarPorCliente(req.params.clienteId));
});

module.exports = { criar, listar, listarRecentes, listarPorCliente };

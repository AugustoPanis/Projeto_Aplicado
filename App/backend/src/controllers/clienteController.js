const asyncHandler = require("../utils/asyncHandler");
const clienteService = require("../services/clienteService");

const getAll = asyncHandler(async (req, res) => {
  res.json(await clienteService.getAll());
});

const getById = asyncHandler(async (req, res) => {
  res.json(await clienteService.getById(req.params.id));
});

const criar = asyncHandler(async (req, res) => {
  res.status(201).json(await clienteService.criar(req.body));
});

const update = asyncHandler(async (req, res) => {
  const requesterId = req.usuario?._id.toString();
  res.json(await clienteService.update(req.params.id, req.body, requesterId));
});

const remover = asyncHandler(async (req, res) => {
  const requesterId = req.usuario?._id.toString();
  await clienteService.remover(req.params.id, requesterId);
  res.status(204).send();
});

const testarConexao = asyncHandler(async (req, res) => {
  res.status(200).json(await clienteService.testarConexao(req.params.id));
});

module.exports = { getAll, getById, criar, update, remover, testarConexao };

const TesteRede = require("../models/testeModel");

const create = async (data) => {
  const teste = new TesteRede(data);
  return teste.save();
};

const findById = async (id) =>
  TesteRede.findById(id).populate("cliente", "nome email");

const findAll = async (filter = {}) =>
  TesteRede.find(filter)
    .populate("cliente", "nome email")
    .sort({ data: -1 });

const findRecent = async (limit = 6) =>
  TesteRede.find()
    .populate("cliente", "nome email")
    .sort({ data: -1 })
    .limit(limit);

const findSince = async (date) =>
  TesteRede.find({ data: { $gte: date } })
    .populate("cliente", "nome email")
    .sort({ data: 1 })
    .lean();

const count = async (filter = {}) => TesteRede.countDocuments(filter);

const deleteByCliente = async (clienteId) =>
  TesteRede.deleteMany({ cliente: clienteId });

module.exports = {
  create,
  findById,
  findAll,
  findRecent,
  findSince,
  count,
  deleteByCliente,
};

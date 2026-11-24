const Cliente = require("../models/clienteModels");

const create = async (data) => {
  const cliente = new Cliente(data);
  return cliente.save();
};

const findByCpf = async (cpf) => Cliente.findOne({ cpf });

const findByEmail = async (email) => Cliente.findOne({ email });

const findByTokenApp = async (tokenApp) => Cliente.findOne({ tokenApp });

const getAll = async () => Cliente.find().sort({ nome: 1 });

const getById = async (id) => Cliente.findById(id);

const update = async (id, data) => {
  const cliente = await Cliente.findById(id);
  if (!cliente) return null;

  Object.assign(cliente, data);
  return cliente.save();
};

const touchLastAccess = async (id) => {
  return Cliente.findByIdAndUpdate(
    id,
    { ultimoAcesso: new Date() },
    { returnDocument: "after" }
  );
};

const deleteById = async (id) => Cliente.findByIdAndDelete(id);

const count = async (filter = {}) => Cliente.countDocuments(filter);

module.exports = {
  create,
  findByCpf,
  findByEmail,
  findByTokenApp,
  getAll,
  getById,
  update,
  touchLastAccess,
  deleteById,
  count,
};

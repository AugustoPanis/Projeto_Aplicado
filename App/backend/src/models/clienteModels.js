const mongoose = require("mongoose");

const clienteSchema = new mongoose.Schema(
  {
    cpf: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    nome: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    senha: {
      type: String,
      required: false,
      select: true,
    },
    tokenApp: {
      type: String,
      trim: true,
      default: undefined,
    },
    role: {
      type: String,
      enum: ["cliente", "operador"],
      default: "cliente",
    },
    status: {
      type: String,
      enum: ["ativo", "inativo"],
      default: "ativo",
      index: true,
    },
    ultimoAcesso: {
      type: Date,
      default: null,
    },
    criadoEm: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

clienteSchema.index(
  { tokenApp: 1 },
  { unique: true, partialFilterExpression: { tokenApp: { $type: "string" } } }
);

module.exports = mongoose.model("Cliente", clienteSchema);

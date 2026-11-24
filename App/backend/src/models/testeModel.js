const mongoose = require("mongoose");

const testeSchema = new mongoose.Schema(
  {
    cliente: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cliente",
      required: true,
      index: true,
    },
    clienteNome: {
      type: String,
      trim: true,
    },
    tipo: {
      type: String,
      enum: ["speedtest", "ping", "traceroute", "wifi"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["concluido", "falha", "em_andamento"],
      default: "concluido",
      index: true,
    },
    download: {
      type: Number,
      min: 0,
      default: null,
    },
    upload: {
      type: Number,
      min: 0,
      default: null,
    },
    latencia: {
      type: Number,
      min: 0,
      default: null,
    },
    perdaPacotes: {
      type: Number,
      min: 0,
      default: null,
    },
    jitter: {
      type: Number,
      min: 0,
      default: null,
    },
    servidor: {
      type: String,
      trim: true,
      default: null,
    },
    ipPublico: {
      type: String,
      trim: true,
      default: null,
    },
    dispositivo: {
      type: String,
      trim: true,
      default: null,
    },
    detalhes: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    data: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

testeSchema.index({ cliente: 1, data: -1 });
testeSchema.index({ tipo: 1, data: -1 });

module.exports = mongoose.model("TesteRede", testeSchema);

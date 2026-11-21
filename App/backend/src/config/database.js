const mongoose = require("mongoose");
const { mongoUri, mongoDb } = require("./env");

async function connectDatabase() {
  try {
    await mongoose.connect(mongoUri, { dbName: mongoDb });
    console.log(`MongoDB conectado (db: ${mongoose.connection.name})`);
  } catch (error) {
    console.error("Erro ao conectar no MongoDB:", error.message);
    process.exit(1);
  }
}

module.exports = connectDatabase;

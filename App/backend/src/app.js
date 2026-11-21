const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const { corsOrigin } = require("./config/env");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const clienteRoutes = require("./routes/clienteRoutes");
const testeRoutes = require("./routes/testeRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();

app.use(cookieParser());
app.use(
  cors({
    origin: corsOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Token-App"],
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/auth", authRoutes);
app.use("/clientes", clienteRoutes);
app.use("/testes", testeRoutes);
app.use("/dashboard", dashboardRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Rota não encontrada." });
});

app.use(errorHandler);

module.exports = app;

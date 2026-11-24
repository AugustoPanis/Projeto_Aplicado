const http = require("http");
const { WebSocketServer } = require("ws");
const app = require("./app");
const connectDatabase = require("./config/database");
const { port } = require("./config/env");
const ClienteRepository = require("./repositories/ClienteRepository");
const wsHub = require("./ws/hub");

async function main() {
  await connectDatabase();

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", async (socket, req) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const auth = req.headers.authorization || "";
      const token =
        url.searchParams.get("token") ||
        (auth.startsWith("Bearer ") ? auth.slice(7) : null);

      if (!token) {
        socket.close(4401, "Token ausente");
        return;
      }

      const cliente = await ClienteRepository.findByTokenApp(token);
      if (!cliente || cliente.status !== "ativo") {
        socket.close(4403, "Token inválido");
        return;
      }

      wsHub.register(token, socket);
      socket.send(
        JSON.stringify({
          tipo: "conectado",
          clienteId: cliente._id.toString(),
        })
      );
    } catch (error) {
      socket.close(1011, "Erro ao autenticar");
    }
  });

  server.listen(port, () => {
    console.log(`Servidor rodando na porta ${port}`);
    console.log(`WebSocket em ws://localhost:${port}/ws`);
  });
}

main();

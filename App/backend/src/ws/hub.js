const clientes = new Map();

function register(tokenApp, socket) {
  clientes.set(tokenApp, socket);
  socket.once("close", () => {
    if (clientes.get(tokenApp) === socket) {
      clientes.delete(tokenApp);
    }
  });
}

function send(tokenApp, payload) {
  const socket = clientes.get(tokenApp);
  if (!socket || socket.readyState !== 1) return false;
  socket.send(JSON.stringify(payload));
  return true;
}

function isOnline(tokenApp) {
  const socket = clientes.get(tokenApp);
  return !!socket && socket.readyState === 1;
}

function onlineCount() {
  return clientes.size;
}

module.exports = { register, send, isOnline, onlineCount };

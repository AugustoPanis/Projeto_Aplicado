const toIsoString = (value) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const clienteToDTO = (cliente) => {
  if (!cliente) return null;
  return {
    id: cliente._id.toString(),
    nome: cliente.nome,
    cpf: cliente.cpf,
    email: cliente.email,
    role: cliente.role,
    status: cliente.status,
    tokenApp: cliente.tokenApp || null,
    criadoEm: toIsoString(cliente.criadoEm || cliente.createdAt),
    ultimoAcesso: toIsoString(cliente.ultimoAcesso),
  };
};

const testeToDTO = (teste) => {
  if (!teste) return null;

  const clientePopulado =
    teste.cliente && typeof teste.cliente === "object" && teste.cliente.nome
      ? teste.cliente
      : null;

  const clienteId = clientePopulado
    ? clientePopulado._id.toString()
    : teste.cliente
      ? teste.cliente.toString()
      : null;

  return {
    id: teste._id.toString(),
    userId: clienteId,
    userName: teste.clienteNome || clientePopulado?.nome || "Usuário removido",
    tipo: teste.tipo,
    status: teste.status,
    download: teste.download ?? undefined,
    upload: teste.upload ?? undefined,
    latencia: teste.latencia ?? undefined,
    data: toIsoString(teste.data || teste.createdAt),
  };
};

module.exports = { clienteToDTO, testeToDTO, toIsoString };

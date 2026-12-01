const assert = require("node:assert/strict");
const test = require("node:test");
const { testeToDTO, testeDetalhadoToDTO } = require("../src/utils/dto");

const testeBase = () => ({
  _id: { toString: () => "teste-1" },
  cliente: { toString: () => "cliente-1" },
  clienteNome: "Cliente Teste",
  tipo: "speedtest",
  status: "concluido",
  download: 40,
  upload: 12,
  latencia: 20,
  perdaPacotes: 2,
  jitter: 3,
  servidor: "Cloudflare",
  ipPublico: "203.0.113.8",
  dispositivo: "Android",
  detalhes: { servicos: [{ id: "google", traceroute: [{ ttl: 1 }] }] },
  data: new Date("2026-01-01T10:00:00.000Z"),
});

test("basic test DTO omits technical details", () => {
  const dto = testeToDTO(testeBase());

  assert.equal(dto.id, "teste-1");
  assert.equal(dto.download, 40);
  assert.equal("detalhes" in dto, false);
  assert.equal("perdaPacotes" in dto, false);
});

test("detailed test DTO preserves service traces and diagnostic metadata", () => {
  const dto = testeDetalhadoToDTO(testeBase());

  assert.equal(dto.perdaPacotes, 2);
  assert.equal(dto.jitter, 3);
  assert.equal(dto.ipPublico, "203.0.113.8");
  assert.deepEqual(dto.detalhes.servicos[0].traceroute, [{ ttl: 1 }]);
});

const bcrypt = require("bcryptjs");
const connectDatabase = require("../config/database");
const ClienteRepository = require("../repositories/ClienteRepository");

const NOME = process.env.ADMIN_NOME || "Administrador";
const CPF = (process.env.ADMIN_CPF || "00000000000").replace(/\D/g, "");
const EMAIL = (process.env.ADMIN_EMAIL || "admin@acs.com").toLowerCase();
const SENHA = process.env.ADMIN_SENHA || "admin123";

async function seedAdmin() {
  await connectDatabase();

  const hash = await bcrypt.hash(SENHA, 10);
  const existente =
    (await ClienteRepository.findByCpf(CPF)) ||
    (await ClienteRepository.findByEmail(EMAIL));

  if (existente) {
    existente.nome = NOME;
    existente.cpf = CPF;
    existente.email = EMAIL;
    existente.senha = hash;
    existente.role = "operador";
    existente.status = "ativo";
    await existente.save();
    console.log(`Administrador atualizado: ${EMAIL}`);
  } else {
    await ClienteRepository.create({
      nome: NOME,
      cpf: CPF,
      email: EMAIL,
      senha: hash,
      role: "operador",
      status: "ativo",
      tokenApp: undefined,
      criadoEm: new Date(),
    });
    console.log(`Administrador criado: ${EMAIL}`);
  }

  console.log(`Login: ${EMAIL} / senha definida em ADMIN_SENHA (padrão: admin123)`);
  process.exit(0);
}

seedAdmin().catch((error) => {
  console.error("Falha no seed:", error.message);
  process.exit(1);
});

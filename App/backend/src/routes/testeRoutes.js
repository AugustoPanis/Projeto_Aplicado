const express = require("express");
const adminAuth = require("../middleware/adminAuth");
const appAuth = require("../middleware/appAuth");
const testeController = require("../controllers/testeController");

const router = express.Router();

router.post("/", appAuth, testeController.criar);
router.get("/", adminAuth, testeController.listar);
router.get("/recentes", adminAuth, testeController.listarRecentes);
router.get("/cliente/:clienteId", adminAuth, testeController.listarPorCliente);

module.exports = router;

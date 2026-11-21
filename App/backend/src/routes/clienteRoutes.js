const express = require("express");
const adminAuth = require("../middleware/adminAuth");
const clienteController = require("../controllers/clienteController");

const router = express.Router();

router.use(adminAuth);

router.get("/", clienteController.getAll);
router.get("/:id", clienteController.getById);
router.post("/", clienteController.criar);
router.put("/:id", clienteController.update);
router.delete("/:id", clienteController.remover);
router.post("/:id/testar", clienteController.testarConexao);

module.exports = router;

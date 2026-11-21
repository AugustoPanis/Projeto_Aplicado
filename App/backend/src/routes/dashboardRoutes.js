const express = require("express");
const adminAuth = require("../middleware/adminAuth");
const dashboardController = require("../controllers/dashboardController");

const router = express.Router();

router.use(adminAuth);

router.get("/resumo", dashboardController.getResumo);

module.exports = router;

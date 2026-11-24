const asyncHandler = require("../utils/asyncHandler");
const dashboardService = require("../services/dashboardService");

const getResumo = asyncHandler(async (req, res) => {
  res.json(await dashboardService.getResumo());
});

module.exports = { getResumo };

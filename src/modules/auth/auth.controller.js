const asyncHandler = require("../../common/utils/asyncHandler");
const authService = require("./auth.service");

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body.email, req.body.password);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
});

const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user,
  });
});

const bootstrapStatus = asyncHandler(async (_req, res) => {
  const status = authService.getBootstrapStatus();
  res.status(200).json({
    success: true,
    data: status,
  });
});

const bootstrapAdmin = asyncHandler(async (req, res) => {
  const result = await authService.bootstrapAdmin(req.body);
  res.status(201).json({
    success: true,
    message: "Admin account initialized",
    data: result,
  });
});

module.exports = {
  login,
  me,
  bootstrapStatus,
  bootstrapAdmin,
};

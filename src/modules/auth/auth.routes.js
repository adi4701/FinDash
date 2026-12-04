const express = require("express");
const validate = require("../../common/middleware/validate");
const authenticate = require("../../common/middleware/authenticate");
const { requireActive } = require("../../common/middleware/authorize");
const authController = require("./auth.controller");
const { loginSchema, bootstrapSchema } = require("./auth.validation");

const router = express.Router();

router.get("/bootstrap-status", authController.bootstrapStatus);
router.post("/bootstrap", validate(bootstrapSchema), authController.bootstrapAdmin);
router.post("/login", validate(loginSchema), authController.login);
router.get("/me", authenticate, requireActive, authController.me);

module.exports = router;

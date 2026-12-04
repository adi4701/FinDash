const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const env = require("./config/env");
const routes = require("./routes");
const { notFoundHandler, errorHandler } = require("./common/middleware/errorHandler");

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
    frameguard: false,
    crossOriginEmbedderPolicy: false,
  })
);

const allowedOrigins = env.CORS_ORIGIN
  ? env.CORS_ORIGIN.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : [];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);

app.use(morgan("dev"));
app.use(express.json({ limit: "6mb" }));

app.use("/api/v1", routes);

const frontendDistPath = path.resolve(__dirname, "..", "frontend", "dist");
if (fs.existsSync(frontendDistPath)) {
  app.use(
    "/assets",
    express.static(path.join(frontendDistPath, "assets"), {
      maxAge: "1y",
      immutable: true,
    })
  );
  app.use(
    express.static(frontendDistPath, {
      maxAge: "1h",
      setHeaders(res, filePath) {
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache");
        }
      },
    })
  );

  app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/api")) {
      res.setHeader("Cache-Control", "no-cache");
      return res.sendFile(path.join(frontendDistPath, "index.html"));
    }
    return next();
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

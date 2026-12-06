function normalizeOrigin(rawValue) {
  if (!rawValue || typeof rawValue !== "string") return null;
  const trimmed = rawValue.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

function buildAllowedOrigins(envConfig = {}) {
  const origins = new Set();

  const port = envConfig.PORT || 3000;
  for (const localOrigin of [
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]) {
    origins.add(localOrigin.toLowerCase());
  }

  const candidateLists = [
    envConfig.CORS_ORIGIN,
    envConfig.APP_URL,
    envConfig.SHARED_APP_URL,
  ];

  for (const rawList of candidateLists) {
    if (!rawList || typeof rawList !== "string") continue;
    for (const entry of rawList.split(",")) {
      const normalized = normalizeOrigin(entry);
      if (normalized) origins.add(normalized);
    }
  }

  return origins;
}

function isSameOriginRequest(originHeader, req) {
  if (!originHeader || typeof originHeader !== "string") return false;
  let parsedOrigin;
  try {
    parsedOrigin = new URL(originHeader);
  } catch {
    return false;
  }

  if (parsedOrigin.protocol !== "http:" && parsedOrigin.protocol !== "https:") {
    return false;
  }

  const forwardedHost = req.header("x-forwarded-host");
  const rawHost = (forwardedHost ? forwardedHost.split(",")[0] : req.header("host")) || "";
  const requestHost = rawHost.trim().toLowerCase();
  if (!requestHost) return false;

  if (parsedOrigin.host.toLowerCase() !== requestHost) {
    return false;
  }

  const forwardedProto = req.header("x-forwarded-proto");
  const requestProto = (forwardedProto ? forwardedProto.split(",")[0] : req.protocol || "http")
    .trim()
    .toLowerCase();

  return parsedOrigin.protocol === `${requestProto}:`;
}

function createCorsOptionsDelegate(envConfig = {}) {
  const allowedOrigins = buildAllowedOrigins(envConfig);

  return function corsOptionsDelegate(req, callback) {
    const originHeader = req.header("origin");

    if (!originHeader) {
      return callback(null, { origin: true });
    }

    const normalized = normalizeOrigin(originHeader);
    if (normalized && allowedOrigins.has(normalized)) {
      return callback(null, { origin: originHeader });
    }

    if (isSameOriginRequest(originHeader, req)) {
      return callback(null, { origin: originHeader });
    }

    return callback(null, { origin: false });
  };
}

module.exports = {
  normalizeOrigin,
  buildAllowedOrigins,
  isSameOriginRequest,
  createCorsOptionsDelegate,
};

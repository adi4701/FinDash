const { z } = require("zod");

function validate(schema) {
  return (req, _res, next) => {
    const input = {
      body: req.body,
      query: req.query,
      params: req.params,
    };

    const result = schema.safeParse(input);

    if (!result.success) {
      return next(result.error);
    }

    req.body = result.data.body;
    Object.defineProperty(req, "query", {
      value: result.data.query,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    req.params = result.data.params;
    return next();
  };
}

module.exports = validate;
module.exports.z = z;

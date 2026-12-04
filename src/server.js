const app = require("./app");
const env = require("./config/env");
const { connectDb } = require("./config/db");

async function bootstrap() {
  try {
    await connectDb();
    app.listen(env.PORT, "0.0.0.0", () => {
      console.log(`Server listening on http://0.0.0.0:${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server", error);
    process.exit(1);
  }
}

bootstrap();

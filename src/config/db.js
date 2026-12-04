const mongoose = require("mongoose");
const env = require("./env");

mongoose.set("bufferCommands", false);

let connected = false;

async function connectDb() {
  if (!env.MONGODB_URI) {
    connected = false;
    console.warn("MONGODB_URI not configured — running with in-memory data store");
    return false;
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 2000,
    });
    connected = true;
    return true;
  } catch (error) {
    connected = false;
    console.warn("MongoDB not connected — running with in-memory data store:", error.message);
    return false;
  }
}

function isDbConnected() {
  return connected && mongoose.connection.readyState === 1;
}

module.exports = {
  connectDb,
  isDbConnected,
};

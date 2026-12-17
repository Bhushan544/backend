import fs from "node:fs";
import connectDB from "./db/index.js";

// Fallback for direct `node src/index.js` runs without `--env-file-if-exists=.env`
if (!process.env.MONGODB_URI && fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

connectDB();

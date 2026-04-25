import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const config = {
  development: {
    port: process.env.PORT || 5000,
    mongoUri:
      process.env.MONGODB_URI || "mongodb://localhost:27017/whatsapp_clone",
    jwtSecret: process.env.JWT_SECRET || "your-secret-key",
    clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  },
  production: {
    port: process.env.PORT || 5000,
    mongoUri: process.env.MONGODB_URI,
    jwtSecret: process.env.JWT_SECRET,
    clientUrl: process.env.CLIENT_URL,
  },
};

export default config[process.env.NODE_ENV || "development"];

import path from "path";
import { fileURLToPath } from "url";
import { config } from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(__dirname, ".env") });

export const PORT = process.env.PORT || 8080;
export const DB_USER = process.env.DB_USER;
export const DB_PASSWORD = process.env.DB_PASSWORD;
export const DB_SERVER = process.env.DB_SERVER;
export const DB_DATABASE = process.env.DB_DATABASE;
export const DB_PORT = Number(process.env.DB_PORT) || 3306;

export const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
export const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
export const AWS_REGION = process.env.AWS_REGION || "us-east-1";
export const BUCKET_NAME = process.env.BUCKET_NAME;

const requiredEnvVars = ["DB_USER", "DB_SERVER", "DB_DATABASE", "BUCKET_NAME"];
const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);
if (missingEnvVars.length > 0) {
  console.warn(
    `[config] Faltan variables de entorno requeridas: ${missingEnvVars.join(", ")}. Configura backend/.env tomando como base backend/.env.example.`
  );
}

/**
 * Construye la configuración para los clientes del AWS SDK v3.
 * Si no se definen llaves estáticas, delega la autenticación a la cadena por defecto (ej. IAM Role en EC2).
 */
export const getAwsClientConfig = () => {
  const clientConfig = { region: AWS_REGION };
  if (AWS_ACCESS_KEY_ID && AWS_SECRET_ACCESS_KEY) {
    clientConfig.credentials = {
      accessKeyId: AWS_ACCESS_KEY_ID,
      secretAccessKey: AWS_SECRET_ACCESS_KEY,
    };
  }
  return clientConfig;
};

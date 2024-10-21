import { config } from "dotenv";
config();

export const PORT = process.env.PORT || 80;
export const DB_USER = process.env.DB_USER || "p2_user";
export const DB_PASSWORD = process.env.DB_PASSWORD || "Semi2G14P2Password";
export const DB_SERVER = process.env.DB_SERVER || "semi1-p2-g14-db.cbuyy8km4m8r.us-east-1.rds.amazonaws.com";
export const DB_DATABASE = process.env.DB_DATABASE || "semi1_p2";

export const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID || 'AKIAQKPIMBES6VTEGAPS';
export const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY || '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';
export const AWS_REGION = process.env.AWS_REGION || 'us-east-1';
export const BUCKET_NAME = process.env.BUCKET_NAME || 'practica2-semi1-a-2s2024-imagenes-g14';


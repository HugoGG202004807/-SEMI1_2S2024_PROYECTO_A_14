import mysql from 'mysql2';
import { DB_DATABASE, DB_PASSWORD, DB_SERVER, DB_USER } from "../config.js";

export const dbSettings = {
  host: DB_SERVER,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_DATABASE,
  port: 3306,  // Puerto por defecto de MySQL
};

export const getConnection = async () => {
  try {
    const pool = mysql.createPool(dbSettings);  // No es necesario el `await` aquí.
    return pool.promise();  // Asegura que las conexiones sean basadas en promesas.
  } catch (error) {
    console.error(error);
  }
};

export { mysql };

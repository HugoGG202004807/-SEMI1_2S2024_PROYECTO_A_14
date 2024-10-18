import express from "express";
import cors from "cors";
import morgan from "morgan";

import usersRoutes from "./routes/users.routes.js";
import albumRoutes from "./routes/albums.routes.js"

import { getConnection } from "./database/connection.js";

const app = express();
const corsOptions = {
    origin: '*', // Permite solicitudes de cualquier origen
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], // Métodos permitidos
    allowedHeaders: ['Content-Type', 'Authorization'], // Cabeceras permitidas
};

app.use(cors(corsOptions)); // Usar CORS con las opciones especificadas

app.use(morgan("dev"));
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '10mb' }));



app.get('/health', async (req, res) => {
    let pool;
    try {
        pool = await getConnection();  // Obtener la conexión de la base de datos
        await pool.execute("SELECT 1");  // Ejecutar una consulta simple para verificar conexión
        res.status(200).json({ status: 'OK', message: 'API NodeJs y base de datos funcionando' });
    } catch (error) {
        res.status(500).json({ status: 'FAIL', message: 'Error con la base de datos' });
    }finally {
        if (pool) {
            // Devolver la conexión al pool (si es necesario)
            await pool.end();  // Esto cerraría el pool, si se desea hacer solo para el caso de pruebas
        }
    }
});
app.use("/api", usersRoutes);
app.use("/api", albumRoutes);
export default app;
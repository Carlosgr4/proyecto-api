// server.js - arranca Express y conecta las rutas

import express from "express";
import cors from "cors";
import { prisma } from "./db.js";
import authRouter from "./routes/auth.routes.js";
import tareasRouter from "./routes/tareas.routes.js";

if (!process.env.JWT_SECRET) {
  console.error("Falta JWT_SECRET en el archivo .env (mira el .env.example)");
  process.exit(1);
}

const app = express();

app.use(cors());

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ mensaje: "API de tareas funcionando" });
});

app.use("/auth", authRouter);
app.use("/tareas", tareasRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Esa ruta no existe" });
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El JSON que enviaste está mal escrito" });
  }
  console.error(err);
  res.status(500).json({ error: "Error en el servidor" });
});

try {
  await prisma.$queryRaw`SELECT 1`;
  console.log("Conectado a MySQL");
} catch (error) {
  console.error("No se pudo conectar a MySQL:", error.message);
  console.error("Revisa que MySQL esté encendido y que los datos del .env estén bien");
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, (error) => {
  if (error) {
    console.error("No se pudo encender el servidor:", error.message);
    if (error.code === "EADDRINUSE") {
      console.error(`El puerto ${PORT} ya está ocupado: cierra el otro programa o cambia PORT en el .env`);
    }
    process.exit(1);
  }
  console.log(`Servidor listo en http://localhost:${PORT}`);
});

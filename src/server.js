// server.js - arranca Express y conecta las piezas (no tiene la lógica de las rutas)
import express from "express";
import cors from "cors";
import { prisma } from "./db.js";
import authRouter from "./routes/auth.routes.js";
import tareasRouter from "./routes/tareas.routes.js";

// sin esta frase no se pueden firmar los tokens, mejor avisar de una vez
if (!process.env.JWT_SECRET) {
  console.error("Falta JWT_SECRET en el archivo .env (mira el .env.example)");
  process.exit(1);
}

const app = express();

// CORS: la página corre en otro puerto (por ejemplo 5500) y sin esto
// el navegador bloquea las peticiones a la API
app.use(cors());

// para poder leer el body en JSON (req.body)
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ mensaje: "API de tareas funcionando" });
});

app.use("/auth", authRouter);
app.use("/tareas", tareasRouter);

// si piden una ruta que no existe
app.use((req, res) => {
  res.status(404).json({ error: "Esa ruta no existe" });
});

// errores generales, por ejemplo cuando mandan un JSON mal escrito
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El JSON que enviaste está mal escrito" });
  }
  console.error(err);
  res.status(500).json({ error: "Error en el servidor" });
});

// reviso la conexión con MySQL al arrancar, para enterarme rápido si algo falla
try {
  await prisma.$queryRaw`SELECT 1`;
  console.log("Conectado a MySQL");
} catch (error) {
  console.error("No se pudo conectar a MySQL:", error.message);
  console.error("Revisa que MySQL esté encendido y que los datos del .env estén bien");
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, (error) => {
  // Express 5 llama a esta función con el error si no logra encender (por ejemplo, puerto ocupado)
  if (error) {
    console.error("No se pudo encender el servidor:", error.message);
    if (error.code === "EADDRINUSE") {
      console.error(`El puerto ${PORT} ya está ocupado: cierra el otro programa o cambia PORT en el .env`);
    }
    process.exit(1);
  }
  console.log(`Servidor listo en http://localhost:${PORT}`);
});

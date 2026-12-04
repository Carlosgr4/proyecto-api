// db.js - la conexión a MySQL, ahora con Prisma (Reto 2).
// Prisma escribe el SQL por mí: en vez de db.query("SELECT ...") uso prisma.tareas.findMany().
// Los datos de conexión salen del .env, igual que antes (no están escritos en el código).
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

// el adaptador es el "driver" que habla con MySQL
const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 5,
  // MySQL 8 pide esto cuando la conexión no usa SSL (en mi computador no la usa);
  // sin esta línea puede salir el error "RSA public key is not available client side"
  allowPublicKeyRetrieval: true,
});

// prisma tiene una propiedad por cada tabla: prisma.tareas y prisma.usuarios
export const prisma = new PrismaClient({ adapter });

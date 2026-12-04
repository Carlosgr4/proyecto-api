// auth.middleware.js
// Los middlewares se ejecutan ANTES de la ruta. Si algo está mal responden ellos
// y la ruta ni se entera; si todo está bien llaman a next() y la ruta sigue.
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";

// Revisa que la petición traiga un token válido en el header:
//   Authorization: Bearer <token>
export async function verificarToken(req, res, next) {
  const header = req.headers.authorization ?? "";
  const [tipo, token] = header.split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ error: "Falta el token" });
  }

  let datosToken;
  try {
    datosToken = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Token inválido o vencido" });
  }

  // RETO 1: el rol NO lo saco del token, lo consulto en la base de datos en cada
  // petición. El token puede decir "admin" aunque ya le hayan quitado el rol
  // en MySQL, y no me puedo fiar de eso hasta que el token venza.
  try {
    // Prisma solo acepta ids que sean números enteros que quepan en un INT de MySQL,
    // así que reviso el del token antes de preguntar
    const id = Number(datosToken.id);
    const idValido = Number.isInteger(id) && id > 0 && id <= 2147483647;

    // RETO 2: la consulta ahora la hace Prisma (antes era un SELECT escrito a mano)
    const usuario = idValido
      ? await prisma.usuarios.findUnique({
          where: { id },
          select: { id: true, email: true, rol: true },
        })
      : null;

    if (!usuario) {
      return res.status(401).json({ error: "El usuario de este token ya no existe" });
    }

    req.usuario = usuario; // { id, email, rol } tal como está en la base ahora mismo
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
}

// Va después de verificarToken: deja pasar solo a los administradores
export function soloAdmin(req, res, next) {
  if (req.usuario.rol !== "admin") {
    return res.status(403).json({ error: "Solo un administrador puede hacer esto" });
  }
  next();
}

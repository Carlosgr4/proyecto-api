// auth.middleware.js - revisa el token y el rol

import jwt from "jsonwebtoken";
import { prisma } from "../db.js";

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

  try {
    const id = Number(datosToken.id);
    const idValido = Number.isInteger(id) && id > 0 && id <= 2147483647;

    const usuario = idValido
      ? await prisma.usuarios.findUnique({
          where: { id },
          select: { id: true, email: true, rol: true },
        })
      : null;

    if (!usuario) {
      return res.status(401).json({ error: "El usuario de este token ya no existe" });
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
}

export function soloAdmin(req, res, next) {
  if (req.usuario.rol !== "admin") {
    return res.status(403).json({ error: "Solo un administrador puede hacer esto" });
  }
  next();
}

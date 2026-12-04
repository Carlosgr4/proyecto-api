// auth.routes.js - registro e inicio de sesión
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { validarRegistro, validarLogin, hayErrores } from "../validaciones.js";

const router = express.Router();

// POST /auth/registro
// body: { "email": "...", "password": "..." }
router.post("/registro", async (req, res) => {
  const datos = req.body || {};

  // 1. reviso los datos: un mensaje por cada campo malo
  const errores = validarRegistro(datos);
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Hay datos incorrectos", errores });
  }

  const email = datos.email.trim().toLowerCase();

  try {
    // 2. guardo la clave cifrada con bcrypt (el 10 son las "vueltas" del cifrado)
    const hash = await bcrypt.hash(datos.password, 10);

    // el rol no se lo dejo escoger a nadie: no lo mando y la base le pone "usuario"
    const usuario = await prisma.usuarios.create({
      data: { email, password: hash },
    });

    res.status(201).json({ id: usuario.id, email: usuario.email, rol: usuario.rol });
  } catch (error) {
    // el email es UNIQUE: si ya existe, Prisma avisa con el error P2002
    if (error.code === "P2002") {
      return res.status(409).json({
        error: "Ese correo ya está registrado",
        errores: { email: "Ese correo ya está registrado" },
      });
    }
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

// POST /auth/login
// body: { "email": "...", "password": "..." }  ->  { "token": "..." }
router.post("/login", async (req, res) => {
  const datos = req.body || {};

  const errores = validarLogin(datos);
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Hay datos incorrectos", errores });
  }

  const email = datos.email.trim().toLowerCase();

  try {
    // el email es único, así que uso findUnique (devuelve el usuario o null)
    const usuario = await prisma.usuarios.findUnique({ where: { email } });

    // doy el mismo mensaje si falla el correo o la clave, para no dar pistas
    if (!usuario) {
      return res.status(401).json({ error: "Email o clave incorrectos" });
    }

    // bcrypt.compare revisa la clave contra el hash sin descifrar nada
    const ok = await bcrypt.compare(datos.password, usuario.password);
    if (!ok) {
      return res.status(401).json({ error: "Email o clave incorrectos" });
    }

    // el token dura 1 hora. Está firmado, pero NO cifrado: no meto nada secreto
    const token = jwt.sign(
      { id: usuario.id, email: usuario.email, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({ token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

export default router;

// auth.routes.js - registro e inicio de sesión

import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { validarRegistro, validarLogin, hayErrores } from "../validaciones.js";

const router = express.Router();

router.post("/registro", async (req, res) => {
  const datos = req.body || {};

  const errores = validarRegistro(datos);
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Hay datos incorrectos", errores });
  }

  const email = datos.email.trim().toLowerCase();

  try {
    const hash = await bcrypt.hash(datos.password, 10);

    const usuario = await prisma.usuarios.create({
      data: { email, password: hash },
    });

    res.status(201).json({ id: usuario.id, email: usuario.email, rol: usuario.rol });
  } catch (error) {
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

router.post("/login", async (req, res) => {
  const datos = req.body || {};

  const errores = validarLogin(datos);
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Hay datos incorrectos", errores });
  }

  const email = datos.email.trim().toLowerCase();

  try {
    const usuario = await prisma.usuarios.findUnique({ where: { email } });

    if (!usuario) {
      return res.status(401).json({ error: "Email o clave incorrectos" });
    }

    const ok = await bcrypt.compare(datos.password, usuario.password);
    if (!ok) {
      return res.status(401).json({ error: "Email o clave incorrectos" });
    }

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

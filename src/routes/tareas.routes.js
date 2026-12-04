// tareas.routes.js - endpoints de tareas

import express from "express";
import { prisma } from "../db.js";
import { verificarToken, soloAdmin } from "../middlewares/auth.middleware.js";
import { validarTarea, limpiarTarea, hayErrores } from "../validaciones.js";

const router = express.Router();

router.use(verificarToken);

function aTarea(tarea) {
  return {
    id: tarea.id,
    titulo: tarea.titulo,
    descripcion: tarea.descripcion,
    prioridad: tarea.prioridad,
    fecha_limite: tarea.fecha_limite ? tarea.fecha_limite.toISOString().slice(0, 10) : null,
    completada: tarea.completada,
  };
}

function paraPrisma(campos) {
  const datos = { ...campos };
  if (datos.fecha_limite) {
    datos.fecha_limite = new Date(datos.fecha_limite);
  }
  return datos;
}

function leerId(texto) {
  const id = Number(texto);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

function noExiste(error) {
  return error.code === "P2025";
}

router.get("/", async (req, res) => {
  try {
    const tareas = await prisma.tareas.findMany({
      where: { usuario_id: req.usuario.id },
      orderBy: { id: "desc" },
    });
    res.status(200).json(tareas.map(aTarea));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

router.get("/:id", async (req, res) => {
  const id = leerId(req.params.id);
  if (id === null) {
    return res.status(404).json({ error: "La tarea no existe" });
  }

  try {
    const tarea = await prisma.tareas.findUnique({ where: { id, usuario_id: req.usuario.id } });
    if (!tarea) {
      return res.status(404).json({ error: "La tarea no existe" });
    }
    res.status(200).json(aTarea(tarea));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

router.post("/", async (req, res) => {
  const datos = req.body || {};

  const errores = validarTarea(datos, "crear");
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Hay datos incorrectos", errores });
  }

  const tarea = limpiarTarea(datos);

  try {
    const nueva = await prisma.tareas.create({
      data: { ...paraPrisma(tarea), usuario_id: req.usuario.id },
    });
    res.status(201).json(aTarea(nueva));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

router.put("/:id", async (req, res) => {
  const id = leerId(req.params.id);
  if (id === null) {
    return res.status(404).json({ error: "La tarea no existe" });
  }

  const datos = req.body || {};

  const errores = validarTarea(datos, "reemplazar");
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Hay datos incorrectos", errores });
  }

  const tarea = limpiarTarea(datos);

  try {
    const actualizada = await prisma.tareas.update({
      where: { id, usuario_id: req.usuario.id },
      data: paraPrisma(tarea),
    });
    res.status(200).json(aTarea(actualizada));
  } catch (error) {
    if (noExiste(error)) {
      return res.status(404).json({ error: "La tarea no existe" });
    }
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

router.patch("/:id", async (req, res) => {
  const id = leerId(req.params.id);
  if (id === null) {
    return res.status(404).json({ error: "La tarea no existe" });
  }

  const datos = req.body || {};

  const errores = validarTarea(datos, "modificar");
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Hay datos incorrectos", errores });
  }

  const cambios = limpiarTarea(datos, true);
  if (Object.keys(cambios).length === 0) {
    return res.status(400).json({
      error: "No enviaste ningún campo para modificar",
      errores: {},
    });
  }

  try {
    const actualizada = await prisma.tareas.update({
      where: { id, usuario_id: req.usuario.id },
      data: paraPrisma(cambios),
    });
    res.status(200).json(aTarea(actualizada));
  } catch (error) {
    if (noExiste(error)) {
      return res.status(404).json({ error: "La tarea no existe" });
    }
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

router.delete("/:id", soloAdmin, async (req, res) => {
  const id = leerId(req.params.id);
  if (id === null) {
    return res.status(404).json({ error: "La tarea no existe" });
  }

  try {
    await prisma.tareas.delete({ where: { id } });
    res.status(204).end();
  } catch (error) {
    if (noExiste(error)) {
      return res.status(404).json({ error: "La tarea no existe" });
    }
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

export default router;

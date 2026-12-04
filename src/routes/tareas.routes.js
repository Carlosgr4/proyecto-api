// tareas.routes.js - los 6 endpoints del CRUD de tareas (ahora con Prisma, Reto 2)
// Cada tarea es de un usuario (columna usuario_id): cada quien ve y cambia SOLO las suyas.
import express from "express";
import { prisma } from "../db.js";
import { verificarToken, soloAdmin } from "../middlewares/auth.middleware.js";
import { validarTarea, limpiarTarea, hayErrores } from "../validaciones.js";

const router = express.Router();

// Todas las rutas piden token: sin saber quién eres no se sabe cuáles son tus tareas
router.use(verificarToken);

// Prisma me entrega la fecha como objeto Date; la paso a texto "2026-12-10"
// para que el JSON sea igual que antes y la página siga funcionando sin cambios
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

// Al revés: para guardar, Prisma quiere un objeto Date y no el texto "2026-12-10"
function paraPrisma(campos) {
  const datos = { ...campos };
  if (datos.fecha_limite) {
    datos.fecha_limite = new Date(datos.fecha_limite);
  }
  return datos;
}

// convierte el :id de la URL en número. Si no sirve devuelve null
function leerId(texto) {
  const id = Number(texto);
  // el INT de MySQL llega hasta 2147483647; con un número más grande Prisma da error
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

// cuando un update o un delete no encuentra la fila, Prisma lanza el error P2025
function noExiste(error) {
  return error.code === "P2025";
}

// GET /tareas  -> lista las tareas del usuario que inició sesión (200)
router.get("/", async (req, res) => {
  try {
    // where: solo las tareas cuyo dueño es este usuario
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

// GET /tareas/:id  -> una tarea tuya (200) o 404
router.get("/:id", async (req, res) => {
  const id = leerId(req.params.id);
  if (id === null) {
    return res.status(404).json({ error: "La tarea no existe" });
  }

  try {
    // busco por id Y por dueño: la tarea de otro usuario responde 404, igual que una que no existe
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

// POST /tareas  -> crea una (201). La tarea queda a nombre del usuario que inició sesión.
router.post("/", async (req, res) => {
  const datos = req.body || {};

  const errores = validarTarea(datos, "crear");
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Hay datos incorrectos", errores });
  }

  const tarea = limpiarTarea(datos);

  try {
    // create guarda la tarea y devuelve la fila ya creada (con su id).
    // El dueño sale del token, nunca del body: nadie puede crear tareas a nombre de otro
    const nueva = await prisma.tareas.create({
      data: { ...paraPrisma(tarea), usuario_id: req.usuario.id },
    });
    res.status(201).json(aTarea(nueva));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

// PUT /tareas/:id  -> reemplaza TODOS los campos de una tarea tuya (200), 400 o 404.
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
      where: { id, usuario_id: req.usuario.id }, // solo si la tarea es mía
      data: paraPrisma(tarea),
    });
    res.status(200).json(aTarea(actualizada));
  } catch (error) {
    // P2025: ese id no existe (o es de otro usuario)
    if (noExiste(error)) {
      return res.status(404).json({ error: "La tarea no existe" });
    }
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

// PATCH /tareas/:id  -> cambia solo los campos que lleguen de una tarea tuya (200), 400 o 404.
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
    // con Prisma el update ya cambia solo los campos que le paso en data
    const actualizada = await prisma.tareas.update({
      where: { id, usuario_id: req.usuario.id }, // solo si la tarea es mía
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

// DELETE /tareas/:id  -> borra (204) o 404. Solo admin (el token ya lo revisó router.use).
// El admin puede borrar la tarea de cualquier usuario, por eso aquí el where es solo el id.
router.delete("/:id", soloAdmin, async (req, res) => {
  const id = leerId(req.params.id);
  if (id === null) {
    return res.status(404).json({ error: "La tarea no existe" });
  }

  try {
    await prisma.tareas.delete({ where: { id } });
    res.status(204).end(); // 204 = salió bien y no hay body
  } catch (error) {
    if (noExiste(error)) {
      return res.status(404).json({ error: "La tarea no existe" });
    }
    console.error(error);
    res.status(500).json({ error: "Error en la base de datos" });
  }
});

export default router;

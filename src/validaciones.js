// validaciones.js
// Cada función revisa los datos que llegan y devuelve un objeto con UN mensaje
// por cada campo que tenga error. Si el objeto queda vacío, los datos están bien.
// Ejemplo de lo que devuelve:
//   { titulo: "El título es obligatorio", prioridad: "La prioridad debe ser baja, media o alta" }
// Así la página puede poner cada mensaje debajo de su campo.

const PRIORIDADES = ["baja", "media", "alta"];
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function esTexto(valor) {
  return typeof valor === "string";
}

export function hayErrores(errores) {
  return Object.keys(errores).length > 0;
}

// revisa que la fecha tenga formato AAAA-MM-DD y que exista de verdad (no vale 2026-02-31)
function esFechaValida(valor) {
  if (!esTexto(valor) || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const [anio, mes, dia] = valor.split("-").map(Number);
  if (anio < 1000) {
    return false;
  }
  // creo la fecha y compruebo que no se haya "corrido" (31 de febrero pasa a marzo)
  const fecha = new Date(anio, mes - 1, dia);
  return (
    fecha.getFullYear() === anio &&
    fecha.getMonth() === mes - 1 &&
    fecha.getDate() === dia
  );
}

// ---------- usuarios ----------

export function validarRegistro(datos) {
  const errores = {};
  const { email, password } = datos;

  if (!esTexto(email) || email.trim() === "") {
    errores.email = "El correo es obligatorio";
  } else if (!EMAIL_VALIDO.test(email.trim())) {
    errores.email = "El correo no tiene un formato válido";
  } else if (email.trim().length > 100) {
    errores.email = "El correo no puede tener más de 100 caracteres";
  }

  if (!esTexto(password) || password === "") {
    errores.password = "La contraseña es obligatoria";
  } else if (password.length < 6) {
    errores.password = "La contraseña debe tener mínimo 6 caracteres";
  } else if (password.length > 50) {
    errores.password = "La contraseña no puede tener más de 50 caracteres";
  }

  return errores;
}

// en el login solo reviso que lleguen los dos campos
export function validarLogin(datos) {
  const errores = {};
  const { email, password } = datos;

  if (!esTexto(email) || email.trim() === "") {
    errores.email = "El correo es obligatorio";
  }
  if (!esTexto(password) || password === "") {
    errores.password = "La contraseña es obligatoria";
  }

  return errores;
}

// ---------- tareas ----------

// modo = "crear" (POST), "reemplazar" (PUT) o "modificar" (PATCH)
//  - POST: solo el título es obligatorio, lo demás tiene valor por defecto
//  - PUT: tienen que venir TODOS los campos
//  - PATCH: se revisan solo los campos que lleguen
export function validarTarea(datos, modo) {
  const errores = {};
  const esPatch = modo === "modificar";
  const exigirTodo = modo === "reemplazar";

  // titulo
  if (datos.titulo === undefined) {
    if (!esPatch) {
      errores.titulo = "El título es obligatorio";
    }
  } else if (!esTexto(datos.titulo) || datos.titulo.trim() === "") {
    errores.titulo = "El título es obligatorio";
  } else if (datos.titulo.trim().length < 3) {
    errores.titulo = "El título debe tener mínimo 3 caracteres";
  } else if (datos.titulo.trim().length > 100) {
    errores.titulo = "El título no puede tener más de 100 caracteres";
  }

  // descripcion (puede ir vacía)
  if (datos.descripcion === undefined) {
    if (exigirTodo) {
      errores.descripcion = "La descripción es obligatoria (puede ir vacía)";
    }
  } else if (!esTexto(datos.descripcion)) {
    errores.descripcion = "La descripción debe ser texto";
  } else if (datos.descripcion.trim().length > 255) {
    errores.descripcion = "La descripción no puede tener más de 255 caracteres";
  }

  // prioridad
  if (datos.prioridad === undefined) {
    if (exigirTodo) {
      errores.prioridad = "La prioridad es obligatoria";
    }
  } else if (!PRIORIDADES.includes(datos.prioridad)) {
    errores.prioridad = "La prioridad debe ser baja, media o alta";
  }

  // fecha_limite (puede ir null o vacía si la tarea no tiene fecha)
  if (datos.fecha_limite === undefined) {
    if (exigirTodo) {
      errores.fecha_limite = "La fecha límite es obligatoria (puede ir null)";
    }
  } else if (
    datos.fecha_limite !== null &&
    datos.fecha_limite !== "" &&
    !esFechaValida(datos.fecha_limite)
  ) {
    errores.fecha_limite = "La fecha debe ser real y tener el formato AAAA-MM-DD";
  }

  // completada
  if (datos.completada === undefined) {
    if (exigirTodo) {
      errores.completada = "El campo completada es obligatorio (true o false)";
    }
  } else if (typeof datos.completada !== "boolean") {
    errores.completada = "El campo completada debe ser true o false";
  }

  return errores;
}

// Se llama DESPUÉS de validar. Se queda solo con los campos de la tarea
// (así no se cuela un "id" ni nada raro) y les quita los espacios de sobra.
// Con soloLosQueLlegaron = true (PATCH) devuelve únicamente lo que vino en el body.
export function limpiarTarea(datos, soloLosQueLlegaron = false) {
  const tarea = {};

  if (datos.titulo !== undefined) tarea.titulo = datos.titulo.trim();
  if (datos.descripcion !== undefined) tarea.descripcion = datos.descripcion.trim();
  if (datos.prioridad !== undefined) tarea.prioridad = datos.prioridad;
  if (datos.fecha_limite !== undefined) tarea.fecha_limite = datos.fecha_limite || null;
  if (datos.completada !== undefined) tarea.completada = datos.completada;

  if (soloLosQueLlegaron) {
    return tarea;
  }

  // para POST y PUT: lo que no llegó toma su valor por defecto
  return {
    titulo: "",
    descripcion: "",
    prioridad: "media",
    fecha_limite: null,
    completada: false,
    ...tarea,
  };
}

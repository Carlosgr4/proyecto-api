// validaciones.js - validación de usuarios y tareas

const PRIORIDADES = ["baja", "media", "alta"];
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function esTexto(valor) {
  return typeof valor === "string";
}

export function hayErrores(errores) {
  return Object.keys(errores).length > 0;
}

function esFechaValida(valor) {
  if (!esTexto(valor) || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const [anio, mes, dia] = valor.split("-").map(Number);
  if (anio < 1000) {
    return false;
  }
  const fecha = new Date(anio, mes - 1, dia);
  return (
    fecha.getFullYear() === anio &&
    fecha.getMonth() === mes - 1 &&
    fecha.getDate() === dia
  );
}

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

export function validarTarea(datos, modo) {
  const errores = {};
  const esPatch = modo === "modificar";
  const exigirTodo = modo === "reemplazar";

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

  if (datos.descripcion === undefined) {
    if (exigirTodo) {
      errores.descripcion = "La descripción es obligatoria (puede ir vacía)";
    }
  } else if (!esTexto(datos.descripcion)) {
    errores.descripcion = "La descripción debe ser texto";
  } else if (datos.descripcion.trim().length > 255) {
    errores.descripcion = "La descripción no puede tener más de 255 caracteres";
  }

  if (datos.prioridad === undefined) {
    if (exigirTodo) {
      errores.prioridad = "La prioridad es obligatoria";
    }
  } else if (!PRIORIDADES.includes(datos.prioridad)) {
    errores.prioridad = "La prioridad debe ser baja, media o alta";
  }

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

  if (datos.completada === undefined) {
    if (exigirTodo) {
      errores.completada = "El campo completada es obligatorio (true o false)";
    }
  } else if (typeof datos.completada !== "boolean") {
    errores.completada = "El campo completada debe ser true o false";
  }

  return errores;
}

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

  return {
    titulo: "",
    descripcion: "",
    prioridad: "media",
    fecha_limite: null,
    completada: false,
    ...tarea,
  };
}

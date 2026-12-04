-- tareas.sql
-- Crea la base de datos del proyecto con sus dos tablas: usuarios y tareas.
-- Se corre completo en MySQL Workbench o phpMyAdmin
-- (o en la terminal: mysql -u root -p < tareas.sql)

-- OJO: si la base ya existía, la borra y la crea de nuevo (se pierden los datos)
DROP DATABASE IF EXISTS tareas_db;
CREATE DATABASE tareas_db;
USE tareas_db;

-- Tabla de usuarios
-- password guarda el HASH de bcrypt, nunca la clave en texto normal
CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(100) NOT NULL,
  rol VARCHAR(20) NOT NULL DEFAULT 'usuario'
);

-- Tabla del recurso: tareas
-- Cada tarea es de un usuario (usuario_id). Si se borra el usuario, se borran sus tareas.
CREATE TABLE tareas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  titulo VARCHAR(100) NOT NULL,
  descripcion VARCHAR(255) NOT NULL DEFAULT '',
  prioridad ENUM('baja', 'media', 'alta') NOT NULL DEFAULT 'media',
  fecha_limite DATE NULL,
  completada TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_tareas_usuario (usuario_id),
  CONSTRAINT fk_tareas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
);

-- Usuario administrador de prueba (va primero porque las tareas de ejemplo son suyas)
--   correo: admin@correo.com
--   clave:  admin123
-- (el password de abajo es el hash de bcrypt de "admin123")
-- Es solo para probar en mi computador, no para dejarlo en un servidor de verdad.
INSERT INTO usuarios (email, password, rol) VALUES
  ('admin@correo.com', '$2a$10$USLscv/M3BRQIVog8vazT.4Dk9zKRRAXH9Bn6pxeB4Nwax4y5Z/VG', 'admin');

-- Tareas de ejemplo: son del administrador (usuario_id 1 = el primer usuario que se crea)
INSERT INTO tareas (usuario_id, titulo, descripcion, prioridad, fecha_limite, completada) VALUES
  (1, 'Terminar el proyecto final', 'Subir la API y la página a GitHub', 'alta', '2026-12-10', 0),
  (1, 'Estudiar para el examen', 'Repasar APIs, REST y JWT', 'media', '2026-12-15', 0),
  (1, 'Comprar un cuaderno nuevo', '', 'baja', NULL, 1);

-- Para volver admin a un usuario que ya se registró:
-- UPDATE usuarios SET rol = 'admin' WHERE email = 'tucorreo@correo.com';
-- Para quitarle el rol:
-- UPDATE usuarios SET rol = 'usuario' WHERE email = 'tucorreo@correo.com';

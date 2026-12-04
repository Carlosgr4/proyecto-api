-- tareas.sql - base de datos del proyecto

DROP DATABASE IF EXISTS tareas_db;
CREATE DATABASE tareas_db;
USE tareas_db;

CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(100) NOT NULL,
  rol VARCHAR(20) NOT NULL DEFAULT 'usuario'
);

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

INSERT INTO usuarios (email, password, rol) VALUES
  ('admin@correo.com', '$2a$10$USLscv/M3BRQIVog8vazT.4Dk9zKRRAXH9Bn6pxeB4Nwax4y5Z/VG', 'admin');

INSERT INTO tareas (usuario_id, titulo, descripcion, prioridad, fecha_limite, completada) VALUES
  (1, 'Terminar el proyecto final', 'Subir la API y la página a GitHub', 'alta', '2026-12-10', 0),
  (1, 'Estudiar para el examen', 'Repasar APIs, REST y JWT', 'media', '2026-12-15', 0),
  (1, 'Comprar un cuaderno nuevo', '', 'baja', NULL, 1);

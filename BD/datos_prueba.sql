-- =====================================================================
--  DATOS DE PRUEBA: 12 empresas con su stand
--  Ejecútalo DESPUÉS de BD_FEria.sql (phpMyAdmin > Importar, o pestaña SQL).
--  Se puede lanzar varias veces: no duplica nada.
--
--  Todas las empresas de prueba entran con la contraseña:  Prueba1234
--  (por ejemplo hiberus@prueba.lsbm / Prueba1234)
--  Los stands también se crean solos al abrir stands.html, pero así
--  quedan con el número y la ubicación fijados.
-- =====================================================================

SET NAMES utf8mb4;

INSERT IGNORE INTO empresas (nombre_empresa, persona_contacto, email, password, sector, descripcion, sitio_web, color_avatar) VALUES
('Hiberus', 'Laura Gil', 'hiberus@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Tecnología', 'Consultora tecnológica: desarrollo de software, cloud y transformación digital.', 'https://www.hiberus.com', '#2a3a9c'),
('Numericco', 'Pablo Sanz', 'numericco@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Tecnología', 'Análisis de datos y cuadros de mando para pymes.', NULL, '#1565c0'),
('CloudNova', 'Marta Ruiz', 'cloudnova@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Tecnología', 'Alojamiento web y copias de seguridad en la nube.', NULL, '#4527a0'),
('ByteWorks', 'Sergio Lafuente', 'byteworks@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Tecnología', 'Aplicaciones móviles a medida para Android e iOS.', NULL, '#2a3a9c'),
('Estudio Lumen', 'Elena Martín', 'lumen@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Diseño', 'Identidad de marca, logotipos y diseño gráfico.', NULL, '#c2185b'),
('PixelForma', 'Hugo Navarro', 'pixelforma@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Diseño', 'Diseño web y experiencia de usuario.', NULL, '#6a1b9a'),
('VitaCare', 'Irene López', 'vitacare@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Salud', 'Cuidado a domicilio para personas mayores.', NULL, '#00796b'),
('Fisiomed', 'Álvaro Pérez', 'fisiomed@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Salud', 'Clínica de fisioterapia y readaptación deportiva.', NULL, '#00695c'),
('NutriSalle', 'Nuria Blasco', 'nutrisalle@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Salud', 'Planes de alimentación saludable y menús escolares.', NULL, '#2e7d32'),
('TransExpress', 'Jorge Ibáñez', 'transexpress@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Logística', 'Transporte urgente y paquetería en 24 horas.', NULL, '#d84315'),
('RutaLog', 'Carmen Aznar', 'rutalog@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Logística', 'Gestión de almacenes y rutas de reparto.', NULL, '#5d4037'),
('EcoMarket', 'Raquel Tena', 'ecomarket@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Otro', 'Tienda online de productos ecológicos y de cercanía.', NULL, '#2e7d32');

-- Stand de cada empresa de prueba (número según el sector: T, D, S, L, O)
INSERT IGNORE INTO stands (id_empresa, numero, ubicacion, descripcion)
SELECT id_empresa, 'T-01', 'Pabellón A · Zona Tecnología', descripcion FROM empresas WHERE email = 'hiberus@prueba.lsbm'
UNION ALL SELECT id_empresa, 'T-02', 'Pabellón A · Zona Tecnología', descripcion FROM empresas WHERE email = 'numericco@prueba.lsbm'
UNION ALL SELECT id_empresa, 'T-03', 'Pabellón A · Zona Tecnología', descripcion FROM empresas WHERE email = 'cloudnova@prueba.lsbm'
UNION ALL SELECT id_empresa, 'T-04', 'Pabellón A · Zona Tecnología', descripcion FROM empresas WHERE email = 'byteworks@prueba.lsbm'
UNION ALL SELECT id_empresa, 'D-01', 'Pabellón A · Zona Diseño', descripcion FROM empresas WHERE email = 'lumen@prueba.lsbm'
UNION ALL SELECT id_empresa, 'D-02', 'Pabellón A · Zona Diseño', descripcion FROM empresas WHERE email = 'pixelforma@prueba.lsbm'
UNION ALL SELECT id_empresa, 'S-01', 'Pabellón B · Zona Salud', descripcion FROM empresas WHERE email = 'vitacare@prueba.lsbm'
UNION ALL SELECT id_empresa, 'S-02', 'Pabellón B · Zona Salud', descripcion FROM empresas WHERE email = 'fisiomed@prueba.lsbm'
UNION ALL SELECT id_empresa, 'S-03', 'Pabellón B · Zona Salud', descripcion FROM empresas WHERE email = 'nutrisalle@prueba.lsbm'
UNION ALL SELECT id_empresa, 'L-01', 'Pabellón B · Zona Logística', descripcion FROM empresas WHERE email = 'transexpress@prueba.lsbm'
UNION ALL SELECT id_empresa, 'L-02', 'Pabellón B · Zona Logística', descripcion FROM empresas WHERE email = 'rutalog@prueba.lsbm'
UNION ALL SELECT id_empresa, 'O-01', 'Pabellón C · Zona Otros', descripcion FROM empresas WHERE email = 'ecomarket@prueba.lsbm';

-- Unos votos de ejemplo para que el ranking no salga vacío (visitantes de prueba)
INSERT IGNORE INTO visitantes (nombre, apellidos, email, password, estudios, sector_interes) VALUES
('Ana', 'García', 'ana@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Formación Profesional', 'Tecnología'),
('Luis', 'Moreno', 'luis@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Formación Profesional', 'Tecnología'),
('Sara', 'Ortiz', 'sara@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Formación Profesional', 'Tecnología'),
('Diego', 'Calvo', 'diego@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Formación Profesional', 'Tecnología'),
('Lucía', 'Royo', 'lucia@prueba.lsbm', '$2y$10$GCNoXzIrln/QZ9M1BqyQzOOWMZF1cs5ZagaMB8q1DdVQwVwkZ660a', 'Formación Profesional', 'Tecnología');

INSERT IGNORE INTO votos (id_visitante, id_empresa) SELECT v.id_visitante, e.id_empresa FROM visitantes v, empresas e WHERE v.email = 'ana@prueba.lsbm' AND e.email = 'hiberus@prueba.lsbm';
INSERT IGNORE INTO votos (id_visitante, id_empresa) SELECT v.id_visitante, e.id_empresa FROM visitantes v, empresas e WHERE v.email = 'luis@prueba.lsbm' AND e.email = 'hiberus@prueba.lsbm';
INSERT IGNORE INTO votos (id_visitante, id_empresa) SELECT v.id_visitante, e.id_empresa FROM visitantes v, empresas e WHERE v.email = 'sara@prueba.lsbm' AND e.email = 'vitacare@prueba.lsbm';
INSERT IGNORE INTO votos (id_visitante, id_empresa) SELECT v.id_visitante, e.id_empresa FROM visitantes v, empresas e WHERE v.email = 'diego@prueba.lsbm' AND e.email = 'pixelforma@prueba.lsbm';
INSERT IGNORE INTO votos (id_visitante, id_empresa) SELECT v.id_visitante, e.id_empresa FROM visitantes v, empresas e WHERE v.email = 'lucia@prueba.lsbm' AND e.email = 'hiberus@prueba.lsbm';

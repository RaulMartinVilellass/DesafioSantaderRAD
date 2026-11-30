-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 30-11-2026 a las 12:01:41
-- Versión del servidor: 10.11.16-MariaDB
-- Versión de PHP: 8.3.36

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `feria_empleo`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `empresas`
--

CREATE TABLE `empresas` (
  `id_empresa` int(11) NOT NULL,
  `nombre_empresa` varchar(150) NOT NULL,
  `persona_contacto` varchar(150) DEFAULT NULL,
  `sector` varchar(100) DEFAULT NULL,
  `descripcion` text DEFAULT NULL,
  `sitio_web` varchar(255) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `imagen` mediumtext DEFAULT NULL,
  `color_avatar` varchar(7) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `empresas`
--

INSERT INTO `empresas` (`id_empresa`, `nombre_empresa`, `persona_contacto`, `sector`, `descripcion`, `sitio_web`, `email`, `password`, `telefono`, `imagen`, `color_avatar`) VALUES
(1, 'Prueba', 'Raul', 'Salud', 'pruebaDescripcion', 'https://lasallesantoangel.es/', 'gf@gmail.com', '$2y$10$D6FB6vJUk3nbn3a8/va4xenUE8lHPWlNfMcqCxT9d8lSnn36kgo4a', NULL, 'data:image/jpeg;base64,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', '#4527a0');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `ranking`
--

CREATE TABLE `ranking` (
  `id_rank` int(11) NOT NULL,
  `id_empresa` int(11) NOT NULL,
  `total_votos` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `ranking`
--

INSERT INTO `ranking` (`id_rank`, `id_empresa`, `total_votos`) VALUES
(1, 1, 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `stands`
--

CREATE TABLE `stands` (
  `id_stand` int(11) NOT NULL,
  `id_empresa` int(11) NOT NULL,
  `numero` varchar(20) NOT NULL,
  `ubicacion` varchar(100) DEFAULT NULL,
  `descripcion` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `visitantes`
--

CREATE TABLE `visitantes` (
  `id_visitante` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellidos` varchar(150) DEFAULT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `estudios` varchar(150) DEFAULT NULL,
  `sector_interes` varchar(100) DEFAULT NULL,
  `perfil` text DEFAULT NULL,
  `imagen` mediumtext DEFAULT NULL,
  `color_avatar` varchar(7) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `visitantes`
--

INSERT INTO `visitantes` (`id_visitante`, `nombre`, `apellidos`, `email`, `password`, `estudios`, `sector_interes`, `perfil`, `imagen`, `color_avatar`) VALUES
(1, 'raul', '', 'raul@gmail.com', '$2y$10$T5cMfkqGYwhXmxlDT1Gd3.fc44Wn2HWQHtlAAQQsKrRgTyrlcqXkC', 'Bachillerato', 'Tecnología', NULL, NULL, '#d84315');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `votos`
--

CREATE TABLE `votos` (
  `id_voto` int(11) NOT NULL,
  `id_visitante` int(11) NOT NULL,
  `id_empresa` int(11) NOT NULL,
  `fecha_voto` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `votos`
--

INSERT INTO `votos` (`id_voto`, `id_visitante`, `id_empresa`, `fecha_voto`) VALUES
(1, 1, 1, '2026-11-11 13:08:45');

--
-- Disparadores `votos`
--
DELIMITER $$
CREATE TRIGGER `restar_voto` AFTER DELETE ON `votos` FOR EACH ROW BEGIN
    UPDATE ranking
    SET total_votos = GREATEST(total_votos - 1, 0)
    WHERE id_empresa = OLD.id_empresa;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `sumar_voto` AFTER INSERT ON `votos` FOR EACH ROW BEGIN
    INSERT INTO ranking (id_empresa, total_votos)
    VALUES (NEW.id_empresa, 1)
    ON DUPLICATE KEY UPDATE
        total_votos = total_votos + 1;
END
$$
DELIMITER ;

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `empresas`
--
ALTER TABLE `empresas`
  ADD PRIMARY KEY (`id_empresa`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indices de la tabla `ranking`
--
ALTER TABLE `ranking`
  ADD PRIMARY KEY (`id_rank`),
  ADD UNIQUE KEY `id_empresa` (`id_empresa`);

--
-- Indices de la tabla `stands`
--
ALTER TABLE `stands`
  ADD PRIMARY KEY (`id_stand`),
  ADD UNIQUE KEY `numero` (`numero`),
  ADD UNIQUE KEY `id_empresa` (`id_empresa`);

--
-- Indices de la tabla `visitantes`
--
ALTER TABLE `visitantes`
  ADD PRIMARY KEY (`id_visitante`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indices de la tabla `votos`
--
ALTER TABLE `votos`
  ADD PRIMARY KEY (`id_voto`),
  ADD UNIQUE KEY `id_visitante` (`id_visitante`),
  ADD KEY `id_empresa` (`id_empresa`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `empresas`
--
ALTER TABLE `empresas`
  MODIFY `id_empresa` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `ranking`
--
ALTER TABLE `ranking`
  MODIFY `id_rank` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `stands`
--
ALTER TABLE `stands`
  MODIFY `id_stand` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `visitantes`
--
ALTER TABLE `visitantes`
  MODIFY `id_visitante` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `votos`
--
ALTER TABLE `votos`
  MODIFY `id_voto` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `ranking`
--
ALTER TABLE `ranking`
  ADD CONSTRAINT `ranking_ibfk_1` FOREIGN KEY (`id_empresa`) REFERENCES `empresas` (`id_empresa`) ON DELETE CASCADE;

--
-- Filtros para la tabla `stands`
--
ALTER TABLE `stands`
  ADD CONSTRAINT `stands_ibfk_1` FOREIGN KEY (`id_empresa`) REFERENCES `empresas` (`id_empresa`) ON DELETE CASCADE;

--
-- Filtros para la tabla `votos`
--
ALTER TABLE `votos`
  ADD CONSTRAINT `votos_ibfk_1` FOREIGN KEY (`id_visitante`) REFERENCES `visitantes` (`id_visitante`) ON DELETE CASCADE,
  ADD CONSTRAINT `votos_ibfk_2` FOREIGN KEY (`id_empresa`) REFERENCES `empresas` (`id_empresa`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

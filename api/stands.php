<?php
require __DIR__ . '/db.php';
solo('GET');

$filas = db()->query(
    'SELECT e.id_empresa, e.nombre_empresa, e.sector, e.descripcion, e.sitio_web, e.imagen, e.color_avatar, s.numero, s.ubicacion,
            COALESCE(r.total_votos, 0) AS votos
       FROM stands s
       JOIN empresas e ON e.id_empresa = s.id_empresa
       LEFT JOIN ranking r ON r.id_empresa = e.id_empresa
      ORDER BY e.nombre_empresa'
)->fetchAll();

responder(['ok' => true, 'stands' => $filas]);

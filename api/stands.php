<?php
require __DIR__ . '/db.php';
require __DIR__ . '/stand_auto.php';
solo('GET');

// Las empresas que aún no tienen stand reciben uno automáticamente
try { asegurar_todos_los_stands(); } catch (PDOException $e) { error_log($e->getMessage()); }

$filas = db()->query(
    'SELECT e.id_empresa, e.nombre_empresa, e.sector, e.descripcion, e.sitio_web, e.imagen, e.color_avatar, s.numero, s.ubicacion,
            COALESCE(r.total_votos, 0) AS votos
       FROM empresas e
       LEFT JOIN stands s ON s.id_empresa = e.id_empresa
       LEFT JOIN ranking r ON r.id_empresa = e.id_empresa
      ORDER BY e.nombre_empresa'
)->fetchAll();

responder(['ok' => true, 'stands' => $filas]);

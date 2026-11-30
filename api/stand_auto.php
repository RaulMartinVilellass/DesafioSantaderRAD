<?php
// Crea automáticamente el stand de una empresa a partir de lo que puso al registrarse.
// Se usa al registrar la empresa, al iniciar sesión y al listar los stands
// (así las empresas antiguas que no tenían stand también aparecen en el mapa).

// Prefijo del número y pabellón de cada sector
function datos_sector(?string $sector): array {
    $s = strtolower(trim((string)$sector));
    $s = strtr($s, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'Á' => 'a', 'É' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ú' => 'u']);
    switch ($s) {
        case 'tecnologia': return ['T', 'Pabellón A · Zona Tecnología'];
        case 'diseno':
        case 'diseño':     return ['D', 'Pabellón A · Zona Diseño'];
        case 'salud':      return ['S', 'Pabellón B · Zona Salud'];
        case 'logistica':  return ['L', 'Pabellón B · Zona Logística'];
        default:           return ['O', 'Pabellón C · Zona Otros'];
    }
}

// Devuelve el número de stand de la empresa; si no tiene, lo crea (T-01, T-02, D-01…)
function asegurar_stand(int $idEmpresa): ?string {
    $pdo = db();
    $st = $pdo->prepare('SELECT numero FROM stands WHERE id_empresa = ?');
    $st->execute([$idEmpresa]);
    $numero = $st->fetchColumn();
    if ($numero !== false) return $numero;

    $st = $pdo->prepare('SELECT sector, descripcion FROM empresas WHERE id_empresa = ?');
    $st->execute([$idEmpresa]);
    $e = $st->fetch();
    if (!$e) return null;

    [$prefijo, $ubicacion] = datos_sector($e['sector']);

    // Siguiente número libre del sector. Se reintenta por si dos empresas se registran a la vez.
    for ($intento = 0; $intento < 5; $intento++) {
        $st = $pdo->prepare("SELECT numero FROM stands WHERE numero LIKE ?");
        $st->execute([$prefijo . '-%']);
        $max = 0;
        foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $n) {
            $max = max($max, (int)substr($n, strlen($prefijo) + 1));
        }
        $numero = sprintf('%s-%02d', $prefijo, $max + 1 + $intento);
        try {
            $ins = $pdo->prepare('INSERT INTO stands (id_empresa, numero, ubicacion, descripcion) VALUES (?, ?, ?, ?)');
            $ins->execute([$idEmpresa, $numero, $ubicacion, $e['descripcion']]);
            return $numero;
        } catch (PDOException $ex) {
            if (!es_duplicado($ex)) throw $ex;
            // Si el duplicado es porque la empresa ya tiene stand (otra petición lo creó), se devuelve ese
            $st = $pdo->prepare('SELECT numero FROM stands WHERE id_empresa = ?');
            $st->execute([$idEmpresa]);
            $ya = $st->fetchColumn();
            if ($ya !== false) return $ya;
        }
    }
    return null;
}

// Crea el stand de todas las empresas que todavía no tienen
function asegurar_todos_los_stands(): void {
    $ids = db()->query('SELECT e.id_empresa FROM empresas e LEFT JOIN stands s ON s.id_empresa = e.id_empresa WHERE s.id_stand IS NULL')
               ->fetchAll(PDO::FETCH_COLUMN);
    foreach ($ids as $id) asegurar_stand((int)$id);
}

// Si la empresa cambia de sector en su perfil, su stand se muda a la zona nueva
function actualizar_stand(int $idEmpresa): void {
    $pdo = db();
    $st = $pdo->prepare('SELECT e.sector, e.descripcion, s.numero FROM empresas e LEFT JOIN stands s ON s.id_empresa = e.id_empresa WHERE e.id_empresa = ?');
    $st->execute([$idEmpresa]);
    $e = $st->fetch();
    if (!$e) return;
    if ($e['numero'] === null) { asegurar_stand($idEmpresa); return; }

    [$prefijo, $ubicacion] = datos_sector($e['sector']);
    if (strpos($e['numero'], $prefijo . '-') === 0) {
        $pdo->prepare('UPDATE stands SET descripcion = ? WHERE id_empresa = ?')->execute([$e['descripcion'], $idEmpresa]);
        return;
    }
    // Sector distinto: se borra el stand y se crea otro con el número del nuevo sector
    $pdo->prepare('DELETE FROM stands WHERE id_empresa = ?')->execute([$idEmpresa]);
    asegurar_stand($idEmpresa);
}

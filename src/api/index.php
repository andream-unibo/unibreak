<?php
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

session_start();

require_once __DIR__ . '/../helpers/ResponseHelper.php';

require_once __DIR__ . '/../controllers/ProdottoController.php';
require_once __DIR__ . '/../repositories/ProdottoRepository.php';
require_once __DIR__ . '/../controllers/UserController.php';
require_once __DIR__ . '/../repositories/UserRepository.php';

try {
    require_once __DIR__ . '/../config/database.php';
    $method = $_SERVER['REQUEST_METHOD'];
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
    // Con mod_rewrite SCRIPT_NAME e' /blogtw/api/index.php.
    if (strpos($path, $base) !== 0) {
        ResponseHelper::error('Percorso non valido', 404);
        exit;
    }
    $resource = trim(substr($path, strlen($base)), '/');
    if ($resource === 'index.php') {
        $resource = '';
    }

    if ($resource === 'utenti') {
        $controller = new UserController(new UserRepository($db));
        if ($method === 'GET') {
            $controller->getUsers();
        } elseif ($method === 'POST') {
            $controller->createUser();
        } else {
            methodNotAllowed('GET, POST');
        }
        exit;
    }
    if (preg_match('#^utenti/(\d+)$#', $resource, $matches)) {
        if ($method !== 'GET') {
            methodNotAllowed('GET');
        } else {
            $idUtente = (int) $matches[1];
            (new UserController(new UserRepository($db)))->getUser($idUtente);
        }
        exit;
    }

    if ($resource === 'prodotti') {
        if ($method !== 'GET') {
            header('Allow: GET');
            ResponseHelper::error('Metodo non consentito', 405);
        } else {
            (new ProdottoController(new ProdottoRepository($db)))->getAll();
        }
        exit;
    }
    if (preg_match('#^prodotti/(\d+)/quantita/(\d+)$#', $resource, $matches)) {
        if ($method !== 'PATCH') {
            header('Allow: PATCH');
            ResponseHelper::error('Metodo non consentito', 405);
        } else {
            $idProdotto = (int) $matches[1];
            $delta = (int) $matches[2];
            (new ProdottoController(new ProdottoRepository($db)))->increment($idProdotto, $delta);
        }
        exit;
    }

    ResponseHelper::error('Endpoint non trovato', 404);
} catch (mysqli_sql_exception $e) {
    // Gli errori di vincolo sono tipicamente dovuti a ID autore/categoria inesistenti.
    if (in_array($e->getCode(), array(1452, 1062), true)) {
        ResponseHelper::error('Riferimento a un autore o a una categoria non valido', 400);
    } else {
        ResponseHelper::error('Errore del database: ' . $e->getMessage(), 500);
    }
} catch (Throwable $e) {
    ResponseHelper::error('Errore interno del server: ' . $e->getMessage(), 500);
}

function methodNotAllowed(string $method) {
    header('Allow: {$method}');
    ResponseHelper::error('Metodo non consentito', 405);
}
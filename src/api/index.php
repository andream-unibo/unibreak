<?php
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

session_start();

require_once __DIR__ . '/../helpers/ResponseHelper.php';

require_once __DIR__ . '/../controllers/ProdottoController.php';
require_once __DIR__ . '/../repositories/ProdottoRepository.php';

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

    if ($resource === 'prodotti') {
        $controller = new ProdottoController(new ProdottoRepository($db));
        if ($method === 'GET') {
            $controller->getAll();
        } elseif ($method === 'POST') {
            $controller->crea();
        } else {
            header('Allow: GET, POST');
            ResponseHelper::error('Metodo non consentito', 405);
        }
        exit;
    }
    if ($resource === 'prodottiCompleti') {
        $controller = new ProdottoController(new ProdottoRepository($db));
        if ($method === 'GET') {
            $controller->getAllCompleate();
        } elseif ($method === 'POST') {
            $controller->crea();
        } else {
            header('Allow: GET, POST');
            ResponseHelper::error('Metodo non consentito', 405);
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
    if ($resource === 'prodotti/novita') {
        if ($method !== 'GET') {
            header('Allow: GET');
            ResponseHelper::error('Metodo non consentito', 405);
        } else {
            (new ProdottoController(new ProdottoRepository($db)))->getNovita();
        }
        exit;
    }
    if ($resource === 'categorie') {
        if ($method !== 'GET') {
            header('Allow: GET');
            ResponseHelper::error('Metodo non consentito', 405);
        } else {
            (new ProdottoController(new ProdottoRepository($db)))->getCategory();
        }
        exit;
    }
    if ($resource === 'prodotti/sconti') {
        $controller = new ProdottoController(new ProdottoRepository($db));
        if ($method === 'POST') {
            $controller->creaSconto();
        } else {
            header('Allow: POST');
            ResponseHelper::error('Metodo non consentito', 405);
        }
        exit;
    }
    ResponseHelper::error('Endpoint non trovato', 404);
    // index.php
    if (preg_match('#^ordini/(\d+)/pronto$#', $resource, $matches)) {
        $idOrdine = (int) $matches[1];
        $controller = new OrdineController(new OrdineRepository($db));

        if ($method === 'PATCH') {
            $controller->segnaPronto($idOrdine);
        } else {
            header('Allow: PATCH');
            ResponseHelper::error('Metodo non consentito', 405);
        }
        exit;
    }

    if (preg_match('#^ordini/(\d+)/consegnato$#', $resource, $matches)) {
        $idOrdine = (int) $matches[1];
        $controller = new OrdineController(new OrdineRepository($db));

        if ($method === 'PATCH') {
            $controller->segnaConsegnato($idOrdine);
        } else {
            header('Allow: PATCH');
            ResponseHelper::error('Metodo non consentito', 405);
        }
        exit;
    }
    if ($resource === 'ordini/pronti-consegnati') {
        $controller = new OrdineController(new OrdineRepository($db));

        if ($method === 'GET') {
            $controller->getProntiEConsegnati();
        } else {
            header('Allow: GET');
            ResponseHelper::error('Metodo non consentito', 405);
        }
        exit;
    }
} catch (mysqli_sql_exception $e) {
    if (in_array($e->getCode(), array(1452, 1062), true)) {
        ResponseHelper::error('Riferimento a un autore o a una categoria non valido', 400);
    } else {
        ResponseHelper::error('Errore del database: ' . $e->getMessage(), 500);
    }
} catch (Throwable $e) {
    ResponseHelper::error('Errore interno del server: ' . $e->getMessage(), 500);
}

<?php
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

session_start();
require_once __DIR__ . '/../helpers/ResponseHelper.php';
require_once __DIR__ . '/../repositories/ArticleRepository.php';
require_once __DIR__ . '/../repositories/CategoryRepository.php';
require_once __DIR__ . '/../controllers/ArticleController.php';
require_once __DIR__ . '/../controllers/CategoryController.php';

require_once __DIR__ . '/../repositories/AuthorRepository.php';
require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../controllers/AuthorController.php';
require_once __DIR__ . '/../controllers/ImageController.php';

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

    $extra = ['login'=>'POST', 'logout'=>'POST', 'sessione'=>'GET', 'autori'=>'GET', 'immagini'=>'POST', 'articoli/casuali'=>'GET'];
    if (isset($extra[$resource])) {
        if ($method !== $extra[$resource]) {
            header('Allow: ' . $extra[$resource]);
            ResponseHelper::error('Metodo non consentito', 405); exit;
        }
        $auth = new AuthController(new AuthorRepository($db));
        switch ($resource) {
            case 'login': $auth->login(); break;
            case 'logout': $auth->logout(); break;
            case 'sessione': $auth->session(); break;
            case 'autori': (new AuthorController(new AuthorRepository($db)))->index(); break;
            case 'immagini': (new ImageController())->store(); break;
            case 'articoli/casuali': (new ArticleController(new ArticleRepository($db)))->random(); break;
        }
        exit;
    }

    if ($resource === 'categorie') {
        if ($method !== 'GET') {
            header('Allow: GET');
            ResponseHelper::error('Metodo non consentito', 405);
        } else {
            (new CategoryController(new CategoryRepository($db)))->index();
        }
        exit;
    }

    if ($resource === 'articoli' || preg_match('#^articoli/([^/]+)$#', $resource, $matches)) {
        $controller = new ArticleController(new ArticleRepository($db));
        $id = null;
        if ($resource !== 'articoli') {
            if (!ctype_digit($matches[1]) || (int)$matches[1] < 1) {
                ResponseHelper::error('ID articolo non valido', 400);
                exit;
            }
            $id = (int)$matches[1];
        }
        if ($id === null) {
            if ($method === 'GET') $controller->index();
            elseif ($method === 'POST') $controller->store();
            else {
                header('Allow: GET, POST');
                ResponseHelper::error('Metodo non consentito', 405);
            }
        } else {
            if ($method === 'GET') $controller->show($id);
            elseif ($method === 'PUT') $controller->update($id);
            elseif ($method === 'DELETE') $controller->destroy($id);
            else {
                header('Allow: GET, PUT, DELETE');
                ResponseHelper::error('Metodo non consentito', 405);
            }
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

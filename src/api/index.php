<?php
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

session_start();

require_once __DIR__ . '/../helpers/ResponseHelper.php';
require_once __DIR__ . '/../helpers/Router.php';

require_once __DIR__ . '/../controllers/ProdottoController.php';
require_once __DIR__ . '/../repositories/ProdottoRepository.php';
require_once __DIR__ . '/../controllers/UserController.php';
require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../repositories/UserRepository.php';

try {
    require_once __DIR__ . '/../config/database.php';

    $method = $_SERVER['REQUEST_METHOD'];
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');

    if (strpos($path, $base) !== 0) {
        ResponseHelper::error('Percorso non valido', 404);
        exit;
    }

    $resource = trim(substr($path, strlen($base)), '/');
    if ($resource === 'index.php') {
        $resource = '';
    }

    $userController = new UserController(new UserRepository($db));
    $authController = new AuthController(new UserRepository($db));
    $prodottoController = new ProdottoController(new ProdottoRepository($db));

    $router = new Router();

    $router->post('login', fn() => $authController->login());
    $router->post('logout', fn() => $authController->logout());
    $router->get('me', fn() => $authController->me());

    $router->get('utenti', fn() => $userController->getUsers());
    $router->post('utenti', fn() => $userController->createUser());
    $router->get('utenti/(\d+)', fn(int $id) => $userController->getUser($id));

    $router->get('prodotti', fn() => $prodottoController->getAll());
    $router->patch('prodotti/(\d+)/quantita/(\d+)', fn(int $id, int $delta) => $prodottoController->increment($id, $delta));

    $router->dispatch($method, $resource);
} catch (mysqli_sql_exception $e) {
    if ($e->getCode() === 1062) {
        ResponseHelper::error('Valore già esistente', 409);
    } elseif ($e->getCode() === 1452) {
        ResponseHelper::error('Riferimento a una risorsa inesistente', 400);
    } else {
        ResponseHelper::error('Errore del database: ' . $e->getMessage(), 500);
    }
} catch (Throwable $e) {
    ResponseHelper::error('Errore interno del server: ' . $e->getMessage(), 500);
}

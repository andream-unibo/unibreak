<?php
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

session_start();
require_once __DIR__ . '/../helpers/ResponseHelper.php';

require_once __DIR__ . '/../repositories/ProductRepository.php';
require_once __DIR__ . '/../controllers/ProductController.php';
require_once __DIR__ . '/../repositories/CategoryRepository.php';
require_once __DIR__ . '/../controllers/CategoryController.php';
require_once __DIR__ . '/../repositories/MenuRepository.php';
require_once __DIR__ . '/../controllers/MenuController.php';
require_once __DIR__ . '/../repositories/OrderRepository.php';
require_once __DIR__ . '/../controllers/OrderController.php';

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

    if ($resource === 'categories') {
        if ($method !== 'GET') {
            header('Allow: GET');
            ResponseHelper::error('Metodo non consentito', 405);
        } else {
            (new CategoryController($db))->getCategories();
        }
        exit;
    }

    if ($resource === 'products') {
        if ($method !== 'GET') {
            header('Allow: GET');
            ResponseHelper::error('Metodo non consentito', 405);
        } else {
            (new ProductController($db))->getProducts();
        }
        exit;
    }

    if ($resource === 'menus') {
        if ($method !== 'GET') {
            header('Allow: GET');
            ResponseHelper::error('Metodo non consentito', 405);
        } else {
            (new MenuController($db))->getMenus();
        }
        exit;
    }

    if ($resource === 'orders') {
        $orderController = new OrderController($db);
        if ($method === 'GET') {
            // Usa l'id in sessione se presente, altrimenti ?user_id=... per i test
            $userId = $_SESSION['id_utente'] ?? (int) ($_GET['user_id'] ?? 0);
            if ($userId < 1) {
                ResponseHelper::error('ID utente non valido o mancante', 400);
                exit;
            }
            $orderController->getUserOrders($userId);
        } elseif ($method === 'POST') {
            $orderController->createOrder();
        } else {
            header('Allow: GET, POST');
            ResponseHelper::error('Metodo non consentito', 405);
        }
        exit;
    }

    ResponseHelper::error('Endpoint non trovato', 404);
} catch (PDOException $e) {
    ResponseHelper::error('Errore del database: ' . $e->getMessage(), 500);
} catch (mysqli_sql_exception $e) {
    ResponseHelper::error('Errore del database: ' . $e->getMessage(), 500);
} catch (Throwable $e) {
    ResponseHelper::error('Errore interno del server: ' . $e->getMessage(), 500);
}
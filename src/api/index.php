<?php
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

session_start();

require_once __DIR__ . '/../repositories/ProductRepository.php';
require_once __DIR__ . '/../controllers/ProductController.php';
require_once __DIR__ . '/../repositories/CategoryRepository.php';
require_once __DIR__ . '/../controllers/CategoryController.php';
require_once __DIR__ . '/../repositories/MenuRepository.php';
require_once __DIR__ . '/../controllers/MenuController.php';
require_once __DIR__ . '/../repositories/OrderRepository.php';
require_once __DIR__ . '/../controllers/OrderController.php';

require_once __DIR__ . '/../helpers/ResponseHelper.php';
require_once __DIR__ . '/../helpers/Router.php';

require_once __DIR__ . '/../controllers/UserController.php';
require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../repositories/UserRepository.php';
require_once __DIR__ . '/../controllers/EventController.php';
require_once __DIR__ . '/../repositories/EventRepository.php';
require_once __DIR__ . '/../controllers/CardController.php';
require_once __DIR__ . '/../repositories/CardRepository.php';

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

    $categoryController = new CategoryController($db);
    $productController  = new ProductController($db);
    $menuController     = new MenuController($db);
    $orderController    = new OrderController($db);

    $userController     = new UserController(new UserRepository($db));
    $authController     = new AuthController(new UserRepository($db));
    $eventController    = new EventController(new EventRepository($db));
    $cardController     = new CardController(new CardRepository($db));

    $router = new Router();

    $router->get('categories', fn() => $categoryController->getCategories());
    $router->get('products', fn() => $productController->getProducts());
    $router->get('products/new', fn() => $productController->getNew());
    $router->get('menus', fn() => $menuController->getMenus());

    $router->get('orders', function () use ($orderController) {
        // Use session user_id if present, otherwise ?user_id=... for testing
        $userId = $_SESSION['user_id'] ?? (int) ($_GET['user_id'] ?? 0);
        if ($userId < 1) {
            ResponseHelper::error('Invalid or missing user ID', 400);
            return;
        }
        $orderController->getUserOrders($userId);
    });
    $router->post('orders', fn() => $orderController->createOrder());
    $router->post('orders/from-card', function () use ($orderController) {
        $managerId = (int) ($_SESSION['manager_id'] ?? 0);
        if ($managerId <= 0) {
            ResponseHelper::error('Unauthorized', 401);
            return;
        }
        $orderController->createOrderFromCard($managerId);
    });

    $router->post('login', fn() => $authController->login());
    $router->post('manager/login', fn() => $authController->managerLogin());
    $router->post('logout', fn() => $authController->logout());
    $router->get('me', fn() => $authController->me());

    $router->get('users', fn() => $userController->getUsers());
    $router->post('users', fn() => $userController->createUser());
    $router->get('users/(\d+)', fn(int $id) => $userController->getUser($id));
    $router->post('me/recharge', fn() => $userController->rechargeBalance());
    $router->post('me/profile-image', fn() => $userController->uploadProfileImage());

    $router->post('events', fn() => $eventController->createEvent());
    $router->get('events', fn() => $eventController->getMyEvents());
    $router->get('events/([A-Za-z0-9_-]+)/orders', fn(string $code) => $eventController->getEventOrders($code));

    $router->get('cards', fn() => $cardController->getCards());
    $router->get('cards/owned', fn() => $cardController->getMyCards());
    $router->post('cards/(\d+)/purchase', fn(int $id) => $cardController->purchaseCard($id));
    $router->post('cards/(\d+)/use', fn(int $id) => $cardController->useStamp($id));

    $router->post('manager/products', fn() => $productController->create());
    $router->get('manager/products/all', fn() => $productController->getAll());
    $router->get('manager/products/complete', fn() => $productController->getAllComplete());
    $router->post('manager/products/discounts', fn() => $productController->createDiscount());
    $router->patch(
        'manager/products/(\d+)/quantity/(\d+)',
        fn(int $id, int $delta) => $productController->increment($id, $delta)
    );

    $router->get('manager/orders/preparing', fn() => $orderController->getPreparing());
    $router->get('manager/orders/ready', fn() => $orderController->getReady());
    $router->patch('manager/orders/(\d+)/ready', function (int $id) use ($orderController) {
        $managerId = (int) ($_SESSION['manager_id'] ?? 0);
        if ($managerId <= 0) {
            ResponseHelper::error('Unauthorized', 401);
            return;
        }
        $orderController->markAsReady($id, $managerId);
    });
    $router->patch('manager/orders/(\d+)/delivered', function (int $id) use ($orderController) {
        $managerId = (int) ($_SESSION['manager_id'] ?? 0);
        if ($managerId <= 0) {
            ResponseHelper::error('Unauthorized', 401);
            return;
        }
        $orderController->markAsDelivered($id, $managerId);
    });
    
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

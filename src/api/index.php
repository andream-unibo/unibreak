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
require_once __DIR__ . '/../controllers/EventController.php';
require_once __DIR__ . '/../repositories/EventRepository.php';
require_once __DIR__ . '/../controllers/CardController.php';
require_once __DIR__ . '/../repositories/CardRepository.php';
require_once __DIR__ . '/../repositories/OrdineRepository.php';
require_once __DIR__ . '/../controllers/OrdineController.php';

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
    $eventController = new EventController(new EventRepository($db));
    $cardController = new CardController(new CardRepository($db));
    $ordineController = new OrdineController(new OrdineRepository($db));
    
    $router = new Router();
    
    $router->post('login', fn() => $authController->login());
    $router->post('logout', fn() => $authController->logout());
    $router->get('me', fn() => $authController->me());
    
    $router->get('utenti', fn() => $userController->getUsers());
    $router->post('utenti', fn() => $userController->createUser());
    $router->get('utenti/(\d+)', fn(int $id) => $userController->getUser($id));
    
    $router->post('eventi', fn() => $eventController->createEvent());
    $router->get('eventi', fn() => $eventController->getMyEvents());
    
    $router->get('tessere', fn() => $cardController->getCards());
    $router->get('tessere/possedute', fn() => $cardController->getMyCards());
    $router->post('tessere/(\d+)/acquista', fn(int $id) => $cardController->purchaseCard($id));
    $router->post('tessere/(\d+)/usa', fn(int $id) => $cardController->useStamp($id));
    
    $router->post('prodotti', fn() => $prodottoController->crea());
    $router->get('prodotti', fn() => $prodottoController->getAll());
    $router->get('prodottiCompleti', fn() => $prodottoController->getAllCompleate());
    $router->get('prodotti/novita', fn()=>$prodottoController->getNovita());
    $router->get('categorie', fn()=>$prodottoController->getCategory());
    $router->post('prodotti/sconti', fn()=>$prodottoController->creaSconto());
    $router->patch(
        'prodotti/(\d+)/quantita/(\d+)', 
        fn(int $id, int $delta) => $prodottoController->increment($id, $delta)
    );

    // $router->get('#^ordini/(\d+)/pronto$#', fn()=>$ordineController->segnaPronto());
    // $router->get('#^ordini/(\d+)/consegnato$#', fn()=>$ordineController->segnaConsegnato());
    // $router->get('ordini/pronti-consegnati', fn()=>$ordineController->getProntiEConsegnati());

    $router->get('ordini/in-preparazione', fn() => $ordineController->getInPreparazione());
    $router->get('ordini/da-consegnare', fn() => $ordineController->getDaConsegnare());
    $router->patch('ordini/(\d+)/pronto', fn(int $id) => $ordineController->segnaDaConsegnare($id));
    $router->patch('ordini/(\d+)/consegnato', fn(int $id) => $ordineController->segnaConsegnato($id));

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

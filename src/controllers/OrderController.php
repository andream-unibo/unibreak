<?php

class OrderController
{
    private OrderRepository $orderRepository;

    public function __construct(mysqli $db)
    {
        $this->orderRepository = new OrderRepository($db);
    }

    public function createOrder(): void
    {
        try {
            $input = json_decode(file_get_contents('php://input'), true);

            if (!$input) {
                ResponseHelper::json(['error' => 'Invalid JSON payload'], 400);
                return;
            }

            $products = $input['products'] ?? [];
            $menus = $input['menus'] ?? [];

            if (empty($products) && empty($menus)) {
                ResponseHelper::json(['error' => 'Order must contain at least one product or menu'], 400);
                return;
            }

            if (empty($input['pickup_name']) || empty($input['pickup_time']) || empty($input['payment_method'])) {
                ResponseHelper::json(['error' => 'Missing required order fields'], 400);
                return;
            }

            if (!empty($_SESSION['user_id'])) {
                $input['user_id'] = (int) $_SESSION['user_id'];
            }

            $result = $this->orderRepository->createOrder($input, $products, $menus);

            $response = [
                'message'  => 'Order created successfully',
                'order_id' => $result['order_id'],
            ];
            if ($result['account_balance'] !== null) {
                $response['account_balance'] = $result['account_balance'];
            }

            ResponseHelper::json($response, 201);
        } catch (Throwable $e) {
            $code = $e->getCode();
            $status = in_array($code, [400, 403, 404], true) ? $code : 500;
            ResponseHelper::json(['error' => $e->getMessage()], $status);
        }
    }

    public function createOrderFromCard(int $managerId): void
    {
        try {
            $input = json_decode(file_get_contents('php://input'), true);

            if (!$input) {
                ResponseHelper::json(['error' => 'Invalid JSON payload'], 400);
                return;
            }

            $purchasedCardId = (int) ($input['purchased_card_id'] ?? 0);
            $qty = (int) ($input['qty'] ?? 0);

            if ($purchasedCardId < 1 || $qty < 1) {
                ResponseHelper::json(['error' => 'Valid purchased_card_id and qty are required'], 400);
                return;
            }

            $orderId = $this->orderRepository->createOrderFromCard($purchasedCardId, $qty, $managerId);

            ResponseHelper::json([
                'message'           => 'Order from card created successfully',
                'order_id'          => $orderId,
                'purchased_card_id' => $purchasedCardId,
                'qty'               => $qty,
                'status'            => 'delivered',
                'manager_id'        => $managerId,
            ], 201);
        } catch (Throwable $e) {
            $code = $e->getCode();
            $status = in_array($code, [400, 403, 404], true) ? $code : 500;
            ResponseHelper::json(['error' => $e->getMessage()], $status);
        }
    }

    public function getUserOrders(int $userId): void
    {
        try {
            $orders = $this->orderRepository->getOrdersByUser($userId);

            foreach ($orders as &$order) {
                $orderId = (int) $order['order_id'];
                $order['products'] = $this->orderRepository->getOrderProducts($orderId);
                $order['menus'] = $this->orderRepository->getOrderMenus($orderId);
            }

            ResponseHelper::json($orders, 200);
        } catch (Throwable $e) {
            ResponseHelper::json(['error' => 'Failed to load orders'], 500);
        }
    }

    public function markAsReady(int $orderId, int $managerId): void
    {
        if (!$this->orderRepository->exists($orderId)) {
            ResponseHelper::error('Order not found', 404);
            return;
        }

        $this->orderRepository->markAsReady($orderId, $managerId);

        ResponseHelper::json([
            'message'    => "Order updated to 'ready'",
            'order_id'   => $orderId,
            'status'     => 'ready',
            'manager_id' => $managerId,
        ], 200);
    }

    public function markAsDelivered(int $orderId, int $managerId): void
    {
        if (!$this->orderRepository->exists($orderId)) {
            ResponseHelper::error('Order not found', 404);
            return;
        }

        $this->orderRepository->markAsDelivered($orderId, $managerId);

        ResponseHelper::json([
            'message'    => "Order updated to 'delivered'",
            'order_id'   => $orderId,
            'status'     => 'delivered',
            'manager_id' => $managerId,
        ], 200);
    }

    public function getPreparing(): void
    {
        $orders = $this->orderRepository->getPreparingOrders();
        ResponseHelper::json($orders, 200);
    }

    public function getReady(): void
    {
        $orders = $this->orderRepository->getReadyOrders();
        ResponseHelper::json($orders, 200);
    }
}

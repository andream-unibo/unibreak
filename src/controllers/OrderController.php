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

            $orderId = $this->orderRepository->createOrder($input, $products, $menus);

            ResponseHelper::json([
                'message'  => 'Order created successfully',
                'order_id' => $orderId,
            ], 201);
        } catch (Throwable $e) {
            ResponseHelper::json(['error' => $e->getMessage()], 500);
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

    public function markAsReady(int $orderId): void
    {
        if (!$this->orderRepository->exists($orderId)) {
            ResponseHelper::error('Order not found', 404);
            return;
        }

        $this->orderRepository->markAsReady($orderId);

        ResponseHelper::json([
            'message'  => "Order updated to 'ready'",
            'order_id' => $orderId,
            'status'   => 'ready',
        ], 200);
    }

    public function markAsDelivered(int $orderId): void
    {
        if (!$this->orderRepository->exists($orderId)) {
            ResponseHelper::error('Order not found', 404);
            return;
        }

        $this->orderRepository->markAsDelivered($orderId);

        ResponseHelper::json([
            'message'  => "Order updated to 'delivered'",
            'order_id' => $orderId,
            'status'   => 'delivered',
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

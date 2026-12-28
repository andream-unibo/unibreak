<?php
class OrderController {
    private OrderRepository $orderRepository;

    public function __construct(mysqli $db) {
        $this->orderRepository = new OrderRepository($db);
    }

    public function createOrder(): void {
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

            if (empty($input['nome_ritiro']) || empty($input['ora_ritiro']) || empty($input['metodo_pagamento'])) {
                ResponseHelper::json(['error' => 'Missing required order fields'], 400);
                return;
            }

            $orderId = $this->orderRepository->createOrder($input, $products, $menus);

            ResponseHelper::json([
                'message'   => 'Order created successfully',
                'id_ordine' => $orderId
            ], 201);
        } catch (Throwable $e) {
            ResponseHelper::json(['error' => $e->getMessage()], 500);
        }
    }

    public function getUserOrders(int $userId): void {
        try {
            $orders = $this->orderRepository->getOrdersByUser($userId);

            foreach ($orders as &$order) {
                $orderId = (int) $order['id_ordine'];
                $order['products'] = $this->orderRepository->getOrderProducts($orderId);
                $order['menus'] = $this->orderRepository->getOrderMenus($orderId);
            }

            ResponseHelper::json($orders, 200);
        } catch (Throwable $e) {
            ResponseHelper::json(['error' => 'Failed to load orders'], 500);
        }
    }
}
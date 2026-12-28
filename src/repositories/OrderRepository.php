<?php

class OrderRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function createOrder(array $orderData, array $products = [], array $menus = []): int
    {
        try {
            $this->db->begin_transaction();

            $sqlOrder = "
                INSERT INTO `order` (
                    ordered_at,
                    pickup_time,
                    pickup_name,
                    table_number,
                    takeaway,
                    payment_method,
                    status,
                    type,
                    total_price,
                    user_id
                ) VALUES (
                    NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?
                )
            ";

            $pickupTime    = $orderData['pickup_time'];
            $pickupName    = $orderData['pickup_name'];
            $tableNumber   = isset($orderData['table_number']) ? (int) $orderData['table_number'] : null;
            $takeaway      = !empty($orderData['takeaway']) ? 1 : 0;
            $paymentMethod = $orderData['payment_method'];
            $status        = $orderData['status'] ?? 'preparing';
            $type          = $orderData['type'] ?? 'app';
            $totalPrice    = (float) ($orderData['total_price'] ?? 0);
            $userId        = isset($orderData['user_id']) ? (int) $orderData['user_id'] : null;

            $stmt = $this->db->prepare($sqlOrder);
            $stmt->bind_param(
                'ssiisssdi',
                $pickupTime,
                $pickupName,
                $tableNumber,
                $takeaway,
                $paymentMethod,
                $status,
                $type,
                $totalPrice,
                $userId
            );
            $stmt->execute();

            $orderId = (int) $this->db->insert_id;

            if (!empty($products)) {
                $sqlProd = "INSERT INTO order_product (order_id, product_id, qty) VALUES (?, ?, ?)";
                $stmtProd = $this->db->prepare($sqlProd);

                foreach ($products as $item) {
                    $productId = (int) $item['product_id'];
                    $qty       = (int) $item['qty'];
                    $stmtProd->bind_param('iii', $orderId, $productId, $qty);
                    $stmtProd->execute();
                }
            }

            if (!empty($menus)) {
                $sqlMenu = "INSERT INTO order_menu (order_id, menu_id, qty) VALUES (?, ?, ?)";
                $stmtMenu = $this->db->prepare($sqlMenu);

                foreach ($menus as $item) {
                    $menuId = (int) $item['menu_id'];
                    $qty    = (int) $item['qty'];
                    $stmtMenu->bind_param('iii', $orderId, $menuId, $qty);
                    $stmtMenu->execute();
                }
            }

            $this->db->commit();
            return $orderId;
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    public function getOrdersByUser(int $userId): array
    {
        $sql = "
            SELECT
                order_id,
                ordered_at,
                pickup_time,
                pickup_name,
                table_number,
                takeaway,
                payment_method,
                status,
                type,
                total_price
            FROM `order`
            WHERE user_id = ?
            ORDER BY ordered_at DESC
        ";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function getOrderProducts(int $orderId): array
    {
        $sql = "
            SELECT
                p.product_id,
                p.name,
                p.base_price,
                op.qty
            FROM order_product op
            JOIN product p ON op.product_id = p.product_id
            WHERE op.order_id = ?
        ";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $orderId);
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function getOrderMenus(int $orderId): array
    {
        $sql = "
            SELECT
                m.menu_id,
                m.name,
                m.menu_price,
                om.qty
            FROM order_menu om
            JOIN menu m ON om.menu_id = m.menu_id
            WHERE om.order_id = ?
        ";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $orderId);
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function markAsReady(int $orderId): bool
    {
        return $this->updateStatus($orderId, 'ready');
    }

    public function markAsDelivered(int $orderId): bool
    {
        return $this->updateStatus($orderId, 'delivered');
    }

    private function updateStatus(int $orderId, string $newStatus): bool
    {
        $sql = "UPDATE `order` SET status = ? WHERE order_id = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('si', $newStatus, $orderId);
        $stmt->execute();

        $updated = $stmt->affected_rows > 0;
        $stmt->close();

        return $updated;
    }

    public function exists(int $orderId): bool
    {
        $sql = "SELECT 1 FROM `order` WHERE order_id = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $orderId);
        $stmt->execute();
        $stmt->store_result();
        $exists = $stmt->num_rows > 0;
        $stmt->close();

        return $exists;
    }

    public function getPreparingOrders(): array
    {
        return $this->getOrdersByStatus('preparing');
    }

    public function getReadyOrders(): array
    {
        return $this->getOrdersByStatus('ready');
    }

    private function getOrdersByStatus(string $status): array
    {
        $sql = "SELECT
                    o.order_id,
                    o.status,
                    o.ordered_at,
                    o.pickup_time,
                    o.pickup_name,
                    op.product_id,
                    p.name AS product_name,
                    op.qty AS quantity
                FROM `order` o
                LEFT JOIN order_product op ON o.order_id = op.order_id
                LEFT JOIN product p ON op.product_id = p.product_id
                WHERE o.status = ?
                ORDER BY o.order_id ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('s', $status);
        $stmt->execute();
        $result = $stmt->get_result();
        $rows = $result->fetch_all(MYSQLI_ASSOC);
        $stmt->close();

        $orders = [];
        foreach ($rows as $row) {
            $id = (int) $row['order_id'];
            if (!isset($orders[$id])) {
                $orders[$id] = [
                    'order_id'    => $id,
                    'status'      => $row['status'],
                    'ordered_at'  => $row['ordered_at'],
                    'pickup_time' => $row['pickup_time'],
                    'pickup_name' => $row['pickup_name'],
                    'products'    => [],
                ];
            }
            if ($row['product_id'] !== null) {
                $orders[$id]['products'][] = [
                    'product_id' => (int) $row['product_id'],
                    'name'       => $row['product_name'],
                    'quantity'   => (int) $row['quantity'],
                ];
            }
        }

        return array_values($orders);
    }
}

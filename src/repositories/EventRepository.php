<?php

class EventRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function createEvent(string $code, int $userId): string
    {
        $sql = "INSERT INTO event (code, user_id) VALUES (?, ?)";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('si', $code, $userId);
        $stmt->execute();

        return $code;
    }

    public function getEventsByUser(int $userId): array
    {
        $sql = "SELECT code, active, created_at, user_id
                FROM event
                WHERE user_id = ?
                ORDER BY created_at DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $userId);
        $stmt->execute();

        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function existsByCode(string $code): bool
    {
        $sql = "SELECT 1 FROM event WHERE code = ? LIMIT 1";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('s', $code);
        $stmt->execute();

        return $stmt->get_result()->fetch_row() !== null;
    }

    public function isOwnedByUser(string $code, int $userId): bool
    {
        $sql = "SELECT 1 FROM event WHERE code = ? AND user_id = ? LIMIT 1";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('si', $code, $userId);
        $stmt->execute();

        return $stmt->get_result()->fetch_row() !== null;
    }

    public function getOrdersByEventCode(string $code): array
    {
        $sql = "SELECT
                    order_id,
                    ordered_at,
                    pickup_time,
                    pickup_name,
                    table_number,
                    status,
                    total_price
                FROM `order`
                WHERE event_code = ?
                ORDER BY ordered_at DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('s', $code);
        $stmt->execute();
        $orders = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

        $stmtProd = $this->db->prepare("
            SELECT p.name, op.qty
            FROM order_product op
            JOIN product p ON op.product_id = p.product_id
            WHERE op.order_id = ?
        ");
        $stmtMenu = $this->db->prepare("
            SELECT m.name, om.qty
            FROM order_menu om
            JOIN menu m ON om.menu_id = m.menu_id
            WHERE om.order_id = ?
        ");

        foreach ($orders as &$order) {
            $orderId = (int) $order['order_id'];

            $stmtProd->bind_param('i', $orderId);
            $stmtProd->execute();
            $order['products'] = $stmtProd->get_result()->fetch_all(MYSQLI_ASSOC);

            $stmtMenu->bind_param('i', $orderId);
            $stmtMenu->execute();
            $order['menus'] = $stmtMenu->get_result()->fetch_all(MYSQLI_ASSOC);
        }

        return $orders;
    }
}
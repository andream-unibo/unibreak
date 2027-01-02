<?php

class OrderRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function createOrder(array $orderData, array $products = [], array $menus = []): array
    {
        try {
            $this->db->begin_transaction();

            $newBalance = null;
            $userId = !empty($orderData['user_id']) ? (int) $orderData['user_id'] : null;
            $eventCode = !empty($orderData['event_code']) ? trim((string) $orderData['event_code']) : null;
            $totalPrice = (float) ($orderData['total_price'] ?? 0);
            $paymentMethod = $orderData['payment_method'] ?? '';

            // 1a. Se ordine tramite codice evento: verifica l'evento e scala dal conto del creatore
            if ($eventCode !== null) {
                $stmtEvt = $this->db->prepare("SELECT user_id, active FROM event WHERE code = ? LIMIT 1");
                $stmtEvt->bind_param('s', $eventCode);
                $stmtEvt->execute();
                $event = $stmtEvt->get_result()->fetch_assoc();

                if (!$event || !(int) $event['active']) {
                    throw new RuntimeException('Codice evento non valido o non attivo.', 400);
                }

                $creatorId = (int) $event['user_id'];

                if ($totalPrice > 0) {
                    $stmt = $this->db->prepare("SELECT account_balance FROM user WHERE user_id = ? FOR UPDATE");
                    $stmt->bind_param('i', $creatorId);
                    $stmt->execute();
                    $creator = $stmt->get_result()->fetch_assoc();

                    if (!$creator || (float) $creator['account_balance'] < $totalPrice) {
                        throw new RuntimeException('Saldo insufficiente sul conto dell\'organizzatore dell\'evento.', 400);
                    }

                    $stmt = $this->db->prepare("UPDATE user SET account_balance = account_balance - ? WHERE user_id = ?");
                    $stmt->bind_param('di', $totalPrice, $creatorId);
                    $stmt->execute();

                    if ($userId !== null && $userId === $creatorId) {
                        $newBalance = round((float) $creator['account_balance'] - $totalPrice, 2);
                    }
                }
            } elseif ($userId !== null && in_array($paymentMethod, ['carta', 'card'], true) && $totalPrice > 0) {
                // 1b. Ordine normale utente registrato: controlla e scala il saldo personale
                $stmt = $this->db->prepare("SELECT account_balance FROM user WHERE user_id = ? FOR UPDATE");
                $stmt->bind_param('i', $userId);
                $stmt->execute();
                $user = $stmt->get_result()->fetch_assoc();

                if (!$user || (float) $user['account_balance'] < $totalPrice) {
                    throw new RuntimeException('Saldo insufficiente. Ricarica il conto dal profilo.', 400);
                }

                $stmt = $this->db->prepare("UPDATE user SET account_balance = account_balance - ? WHERE user_id = ?");
                $stmt->bind_param('di', $totalPrice, $userId);
                $stmt->execute();

                $newBalance = round((float) $user['account_balance'] - $totalPrice, 2);
            }

            // 2. Scala la quantità disponibile dei prodotti (singoli + quelli nei menù)
            if (!empty($products) || !empty($menus)) {
                $this->decrementProductStock($products, $menus);
            }

            // 3. Crea l'ordine e le righe collegate
            $orderId = $this->insertOrder($orderData);

            if (!empty($products)) {
                $this->insertOrderProducts($orderId, $products);
            }

            if (!empty($menus)) {
                $this->insertOrderMenus($orderId, $menus);
            }

            $this->db->commit();

            return [
                'order_id'        => $orderId,
                'account_balance' => $newBalance,
            ];
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    private function decrementProductStock(array $products, array $menus = []): void
    {
        $qtyByProduct = [];

        // Prodotti singoli
        foreach ($products as $item) {
            $productId = (int) $item['product_id'];
            $qty = (int) $item['qty'];
            if ($productId > 0 && $qty > 0) {
                $qtyByProduct[$productId] = ($qtyByProduct[$productId] ?? 0) + $qty;
            }
        }

        // Prodotti contenuti nei menù
        if (!empty($menus)) {
            $stmtMenuProd = $this->db->prepare("SELECT product_id FROM menu_product WHERE menu_id = ?");

            foreach ($menus as $item) {
                $menuId = (int) $item['menu_id'];
                $menuQty = (int) $item['qty'];
                if ($menuId <= 0 || $menuQty <= 0) {
                    continue;
                }

                $stmtMenuProd->bind_param('i', $menuId);
                $stmtMenuProd->execute();
                $rows = $stmtMenuProd->get_result()->fetch_all(MYSQLI_ASSOC);

                foreach ($rows as $row) {
                    $productId = (int) $row['product_id'];
                    $qtyByProduct[$productId] = ($qtyByProduct[$productId] ?? 0) + $menuQty;
                }
            }
        }

        // Scala available_quantity per ogni prodotto
        $sql = "UPDATE product
                SET available_quantity = available_quantity - ?
                WHERE product_id = ? AND available_quantity >= ?";
        $stmt = $this->db->prepare($sql);

        foreach ($qtyByProduct as $productId => $qty) {
            $stmt->bind_param('iii', $qty, $productId, $qty);
            $stmt->execute();

            if ($stmt->affected_rows === 0) {
                throw new RuntimeException('Quantità non sufficiente in magazzino per uno dei prodotti selezionati.', 400);
            }
        }
    }

    public function createOrderFromCard(int $purchasedCardId, int $qty, int $managerId): int
    {
        if ($purchasedCardId < 1 || $qty < 1 || $managerId < 1) {
            throw new InvalidArgumentException('Invalid purchased_card_id, qty, or manager_id', 400);
        }

        $cardRepository = new CardRepository($this->db);

        try {
            $this->db->begin_transaction();

            $purchasedCard = $cardRepository->getPurchasedCardById($purchasedCardId, true);
            if (!$purchasedCard) {
                throw new RuntimeException('Purchased card not found', 404);
            }

            if ((int) $purchasedCard['remaining_stamps'] < $qty) {
                throw new RuntimeException('Insufficient stamps on card', 400);
            }

            $cardProducts = $cardRepository->getCardProducts((int) $purchasedCard['card_id']);
            if (empty($cardProducts)) {
                throw new RuntimeException('No products associated with this card', 400);
            }

            $userId = (int) $purchasedCard['user_id'];
            $orderData = [
                'pickup_time'          => date('H:i:s'),
                'pickup_name'          => $this->getUserFirstName($userId),
                'table_number'         => null,
                'takeaway'             => false,
                'payment_method'       => 'card',
                'status'               => 'delivered',
                'type'                 => 'from_card',
                'total_price'          => 0.00,
                'user_id'              => $userId,
                'purchased_card_id'    => $purchasedCardId,
                'ready_manager_id'     => $managerId,
                'delivered_manager_id' => $managerId,
            ];

            $orderId = $this->insertOrder($orderData);

            $products = array_map(
                fn(array $row) => [
                    'product_id' => (int) $row['product_id'],
                    'qty'        => $qty,
                ],
                $cardProducts
            );
            $this->insertOrderProducts($orderId, $products);

            if (!$cardRepository->useStamps($purchasedCardId, $qty)) {
                throw new RuntimeException('Insufficient stamps on card', 400);
            }

            $this->db->commit();
            return $orderId;
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    private function getUserFirstName(int $userId): string
    {
        $stmt = $this->db->prepare("SELECT first_name FROM user WHERE user_id = ?");
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        return $row['first_name'] ?? 'Cliente';
    }

    public function insertOrder(array $orderData): int
    {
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
                user_id,
                event_code,
                purchased_card_id,
                ready_manager_id,
                delivered_manager_id
            ) VALUES (
                NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )
        ";

        $pickupTime         = $orderData['pickup_time'];
        $pickupName         = $orderData['pickup_name'];
        $tableNumber        = isset($orderData['table_number']) ? (int) $orderData['table_number'] : null;
        $takeaway           = !empty($orderData['takeaway']) ? 1 : 0;
        $paymentMethod      = $orderData['payment_method'];
        $status             = $orderData['status'] ?? 'preparing';
        $type               = $orderData['type'] ?? 'app';
        $totalPrice         = (float) ($orderData['total_price'] ?? 0);
        $userId             = isset($orderData['user_id']) ? (int) $orderData['user_id'] : null;
        $eventCode          = !empty($orderData['event_code']) ? trim((string) $orderData['event_code']) : null;
        $purchasedCardId    = isset($orderData['purchased_card_id']) ? (int) $orderData['purchased_card_id'] : null;
        $readyManagerId     = isset($orderData['ready_manager_id']) ? (int) $orderData['ready_manager_id'] : null;
        $deliveredManagerId = isset($orderData['delivered_manager_id']) ? (int) $orderData['delivered_manager_id'] : null;

        $stmt = $this->db->prepare($sqlOrder);
        $stmt->bind_param(
            'ssiisssdisiii',
            $pickupTime,
            $pickupName,
            $tableNumber,
            $takeaway,
            $paymentMethod,
            $status,
            $type,
            $totalPrice,
            $userId,
            $eventCode,
            $purchasedCardId,
            $readyManagerId,
            $deliveredManagerId
        );
        $stmt->execute();

        return (int) $this->db->insert_id;
    }

    public function insertOrderProducts(int $orderId, array $products): void
    {
        $sqlProd = "INSERT INTO order_product (order_id, product_id, qty) VALUES (?, ?, ?)";
        $stmtProd = $this->db->prepare($sqlProd);

        foreach ($products as $item) {
            $productId = (int) $item['product_id'];
            $qty       = (int) $item['qty'];
            $stmtProd->bind_param('iii', $orderId, $productId, $qty);
            $stmtProd->execute();
        }
    }

    public function insertOrderMenus(int $orderId, array $menus): void
    {
        $sqlMenu = "INSERT INTO order_menu (order_id, menu_id, qty) VALUES (?, ?, ?)";
        $stmtMenu = $this->db->prepare($sqlMenu);

        foreach ($menus as $item) {
            $menuId = (int) $item['menu_id'];
            $qty    = (int) $item['qty'];
            $stmtMenu->bind_param('iii', $orderId, $menuId, $qty);
            $stmtMenu->execute();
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

    public function markAsReady(int $orderId, int $managerId): bool
    {
        return $this->updateStatus($orderId, $managerId, 'ready');
    }

    public function markAsDelivered(int $orderId, int $managerId): bool
    {
        return $this->updateStatus($orderId, $managerId, 'delivered');
    }

    private function updateStatus(int $orderId, int $managerId, string $newStatus): bool
    {
        $managerColumn = match ($newStatus) {
            'ready' => 'ready_manager_id',
            'delivered' => 'delivered_manager_id',
            default => throw new InvalidArgumentException("Stato non valido: $newStatus"),
        };

        $sql = "UPDATE `order` SET status = ?, {$managerColumn} = ? WHERE order_id = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('sii', $newStatus, $managerId, $orderId);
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
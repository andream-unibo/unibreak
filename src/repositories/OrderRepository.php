<?php
class OrderRepository {
    private PDO $db;

    public function __construct(PDO $db) {
        $this->db = $db;
    }

    public function createOrder(array $orderData, array $products = [], array $menus = []): int {
        try {
            $this->db->beginTransaction();

            $sqlOrder = "
                INSERT INTO ordine (
                    data_ora_ordine,
                    ora_ritiro,
                    nome_ritiro,
                    num_tavolo,
                    da_asporto,
                    metodo_pagamento,
                    stato,
                    tipo,
                    prezzo_totale,
                    id_utente,
                    id_gestore
                ) VALUES (
                    NOW(),
                    :ora_ritiro,
                    :nome_ritiro,
                    :num_tavolo,
                    :da_asporto,
                    :metodo_pagamento,
                    :stato,
                    :tipo,
                    :prezzo_totale,
                    :id_utente,
                    :id_gestore
                )
            ";

            $stmt = $this->db->prepare($sqlOrder);
            $stmt->execute([
                ':ora_ritiro'       => $orderData['ora_ritiro'],
                ':nome_ritiro'      => $orderData['nome_ritiro'],
                ':num_tavolo'       => $orderData['num_tavolo'] ?? null,
                ':da_asporto'       => $orderData['da_asporto'] ? 1 : 0,
                ':metodo_pagamento' => $orderData['metodo_pagamento'],
                ':stato'            => $orderData['stato'] ?? 'in preparazione',
                ':tipo'             => $orderData['tipo'] ?? 'app',
                ':prezzo_totale'    => $orderData['prezzo_totale'],
                ':id_utente'        => $orderData['id_utente'] ?? null,
                ':id_gestore'       => $orderData['id_gestore'] ?? 1
            ]);

            $orderId = (int) $this->db->lastInsertId();

            if (!empty($products)) {
                $sqlProd = "INSERT INTO ordine_prodotto (id_ordine, id_prodotto, qta) VALUES (:id_ordine, :id_prodotto, :qta)";
                $stmtProd = $this->db->prepare($sqlProd);

                foreach ($products as $item) {
                    $stmtProd->execute([
                        ':id_ordine'   => $orderId,
                        ':id_prodotto' => $item['id_prodotto'],
                        ':qta'         => $item['qta']
                    ]);
                }
            }

            if (!empty($menus)) {
                $sqlMenu = "INSERT INTO ordine_menu (id_ordine, id_menu, qta) VALUES (:id_ordine, :id_menu, :qta)";
                $stmtMenu = $this->db->prepare($sqlMenu);

                foreach ($menus as $item) {
                    $stmtMenu->execute([
                        ':id_ordine' => $orderId,
                        ':id_menu'   => $item['id_menu'],
                        ':qta'       => $item['qta']
                    ]);
                }
            }

            $this->db->commit();
            return $orderId;
        } catch (Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    public function getOrdersByUser(int $userId): array {
        $sql = "
            SELECT 
                id_ordine,
                data_ora_ordine,
                ora_ritiro,
                nome_ritiro,
                num_tavolo,
                da_asporto,
                metodo_pagamento,
                stato,
                tipo,
                prezzo_totale
            FROM ordine
            WHERE id_utente = :id_utente
            ORDER BY data_ora_ordine DESC
        ";
        $stmt = $this->db->prepare($sql);
        $stmt->execute([':id_utente' => $userId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function getOrderProducts(int $orderId): array {
        $sql = "
            SELECT 
                p.id_prodotto,
                p.nome,
                p.prezzo_base,
                op.qta
            FROM ordine_prodotto op
            JOIN prodotto p ON op.id_prodotto = p.id_prodotto
            WHERE op.id_ordine = :id_ordine
        ";
        $stmt = $this->db->prepare($sql);
        $stmt->execute([':id_ordine' => $orderId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function getOrderMenus(int $orderId): array {
        $sql = "
            SELECT 
                m.id_menu,
                m.nome,
                m.prezzo_menu,
                om.qta
            FROM ordine_menu om
            JOIN menu m ON om.id_menu = m.id_menu
            WHERE om.id_ordine = :id_ordine
        ";
        $stmt = $this->db->prepare($sql);
        $stmt->execute([':id_ordine' => $orderId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
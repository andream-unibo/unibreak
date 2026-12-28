<?php
class OrderRepository {
    private mysqli $db;

    public function __construct(mysqli $db) {
        $this->db = $db;
    }

    public function createOrder(array $orderData, array $products = [], array $menus = []): int {
        try {
            $this->db->begin_transaction();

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
                    NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                )
            ";

            $oraRitiro       = $orderData['ora_ritiro'];
            $nomeRitiro      = $orderData['nome_ritiro'];
            $numTavolo       = isset($orderData['num_tavolo']) ? (int) $orderData['num_tavolo'] : null;
            $daAsporto       = !empty($orderData['da_asporto']) ? 1 : 0;
            $metodoPagamento = $orderData['metodo_pagamento'];
            $stato           = $orderData['stato'] ?? 'in preparazione';
            $tipo            = $orderData['tipo'] ?? 'app';
            $prezzoTotale    = (float) $orderData['prezzo_totale'];
            $idUtente        = isset($orderData['id_utente']) ? (int) $orderData['id_utente'] : null;
            $idGestore       = (int) ($orderData['id_gestore'] ?? 1);

            $stmt = $this->db->prepare($sqlOrder);
            $stmt->bind_param(
                'ssiisssdii',
                $oraRitiro,
                $nomeRitiro,
                $numTavolo,
                $daAsporto,
                $metodoPagamento,
                $stato,
                $tipo,
                $prezzoTotale,
                $idUtente,
                $idGestore
            );
            $stmt->execute();

            $orderId = (int) $this->db->insert_id;

            if (!empty($products)) {
                $sqlProd = "INSERT INTO ordine_prodotto (id_ordine, id_prodotto, qta) VALUES (?, ?, ?)";
                $stmtProd = $this->db->prepare($sqlProd);

                foreach ($products as $item) {
                    $idProdotto = (int) $item['id_prodotto'];
                    $qta        = (int) $item['qta'];
                    $stmtProd->bind_param('iii', $orderId, $idProdotto, $qta);
                    $stmtProd->execute();
                }
            }

            if (!empty($menus)) {
                $sqlMenu = "INSERT INTO ordine_menu (id_ordine, id_menu, qta) VALUES (?, ?, ?)";
                $stmtMenu = $this->db->prepare($sqlMenu);

                foreach ($menus as $item) {
                    $idMenu = (int) $item['id_menu'];
                    $qta    = (int) $item['qta'];
                    $stmtMenu->bind_param('iii', $orderId, $idMenu, $qta);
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
            WHERE id_utente = ?
            ORDER BY data_ora_ordine DESC
        ";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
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
            WHERE op.id_ordine = ?
        ";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $orderId);
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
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
            WHERE om.id_ordine = ?
        ";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $orderId);
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }
}
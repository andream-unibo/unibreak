<?php

class CardRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function getAllCards(): array
    {
        $sql = "SELECT card_id, name, description, price, stamp_count, image_path
                FROM card
                ORDER BY name";

        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function getCardById(int $cardId): ?array
    {
        $sql = "SELECT card_id, name, description, price, stamp_count, image_path
                FROM card
                WHERE card_id = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $cardId);
        $stmt->execute();

        $card = $stmt->get_result()->fetch_assoc();
        return $card ?: null;
    }

    public function getUserCards(int $userId): array
    {
        $sql = "SELECT
                    pc.purchased_card_id,
                    pc.remaining_stamps,
                    pc.purchased_at,
                    c.card_id,
                    c.name,
                    c.description,
                    c.price,
                    c.stamp_count,
                    c.image_path
                FROM purchased_card pc
                JOIN card c ON pc.card_id = c.card_id
                WHERE pc.user_id = ?
                ORDER BY pc.purchased_at DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $userId);
        $stmt->execute();

        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function purchaseCard(int $userId, int $cardId, int $stamps, float $price): ?array
    {
        $this->db->begin_transaction();

        try {
            // 1. Controlla saldo utente con lock
            $stmt = $this->db->prepare("SELECT account_balance FROM user WHERE user_id = ? FOR UPDATE");
            $stmt->bind_param('i', $userId);
            $stmt->execute();
            $user = $stmt->get_result()->fetch_assoc();

            if (!$user || (float) $user['account_balance'] < $price) {
                $this->db->rollback();
                return null;
            }

            // 2. Scala il saldo
            $stmt = $this->db->prepare("UPDATE user SET account_balance = account_balance - ? WHERE user_id = ?");
            $stmt->bind_param('di', $price, $userId);
            $stmt->execute();

            // 3. Crea la tessera acquistata
            $stmt = $this->db->prepare("INSERT INTO purchased_card (remaining_stamps, user_id, card_id) VALUES (?, ?, ?)");
            $stmt->bind_param('iii', $stamps, $userId, $cardId);
            $stmt->execute();
            $purchasedId = (int) $this->db->insert_id;

            $this->db->commit();

            return [
                'purchased_card_id' => $purchasedId,
                'account_balance'   => round((float) $user['account_balance'] - $price, 2),
            ];
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    public function getPurchasedCardById(int $purchasedCardId, bool $forUpdate = false): ?array
    {
        $sql = "SELECT purchased_card_id, remaining_stamps, user_id, card_id
                FROM purchased_card
                WHERE purchased_card_id = ?";
        if ($forUpdate) {
            $sql .= " FOR UPDATE";
        }

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $purchasedCardId);
        $stmt->execute();

        $card = $stmt->get_result()->fetch_assoc();
        return $card ?: null;
    }

    public function getCardProducts(int $cardId): array
    {
        $sql = "SELECT product_id
                FROM card_product
                WHERE card_id = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $cardId);
        $stmt->execute();

        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function useStamp(int $purchasedCardId): bool
    {
        return $this->useStamps($purchasedCardId, 1);
    }

    public function useStamps(int $purchasedCardId, int $qty): bool
    {
        $sql = "UPDATE purchased_card
                SET remaining_stamps = remaining_stamps - ?
                WHERE purchased_card_id = ? AND remaining_stamps >= ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('iii', $qty, $purchasedCardId, $qty);
        $stmt->execute();

        return $stmt->affected_rows > 0;
    }
}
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
}

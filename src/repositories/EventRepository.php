<?php

class EventRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function createEvent(string $codice, int $idUtente): string
    {
        $sql = "INSERT INTO evento (codice, id_utente) VALUES (?, ?)";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('si', $codice, $idUtente);
        $stmt->execute();

        return $codice;
    }

    public function getEventsByUser(int $idUtente): array
    {
        $sql = "SELECT codice, attivo, data_creazione, id_utente
                FROM evento
                WHERE id_utente = ?
                ORDER BY data_creazione DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $idUtente);
        $stmt->execute();

        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function existsByCode(string $codice): bool
    {
        $sql = "SELECT 1 FROM evento WHERE codice = ? LIMIT 1";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('s', $codice);
        $stmt->execute();

        return $stmt->get_result()->fetch_row() !== null;
    }
}

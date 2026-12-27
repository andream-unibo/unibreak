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
        $sql = "SELECT id_tessera, nome, descrizione, numero_bollini, percorso_immagine
                FROM tessera
                ORDER BY nome";

        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function getCardById(int $idTessera): ?array
    {
        $sql = "SELECT id_tessera, nome, descrizione, numero_bollini, percorso_immagine
                FROM tessera
                WHERE id_tessera = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $idTessera);
        $stmt->execute();

        $card = $stmt->get_result()->fetch_assoc();
        return $card ?: null;
    }

    public function getUserCards(int $idUtente): array
    {
        $sql = "SELECT 
                    ta.id_tessera_acquistata,
                    ta.bollini_residui,
                    ta.data_acquisto,
                    t.id_tessera,
                    t.nome,
                    t.descrizione,
                    t.numero_bollini,
                    t.percorso_immagine
                FROM tessera_acquistata ta
                JOIN tessera t ON ta.id_tessera = t.id_tessera
                WHERE ta.id_utente = ?
                ORDER BY ta.data_acquisto DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $idUtente);
        $stmt->execute();

        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function purchaseCard(int $idUtente, int $idTessera, int $bollini): int
    {
        $sql = "INSERT INTO tessera_acquistata (bollini_residui, id_utente, id_tessera)
                VALUES (?, ?, ?)";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('iii', $bollini, $idUtente, $idTessera);
        $stmt->execute();

        return (int) $this->db->insert_id;
    }

    public function getPurchasedCardById(int $idTesseraAcquistata): ?array
    {
        $sql = "SELECT id_tessera_acquistata, bollini_residui, id_utente, id_tessera
                FROM tessera_acquistata
                WHERE id_tessera_acquistata = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $idTesseraAcquistata);
        $stmt->execute();

        $card = $stmt->get_result()->fetch_assoc();
        return $card ?: null;
    }

    public function useStamp(int $idTesseraAcquistata): bool
    {
        $sql = "UPDATE tessera_acquistata
                SET bollini_residui = bollini_residui - 1
                WHERE id_tessera_acquistata = ? AND bollini_residui > 0";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $idTesseraAcquistata);
        $stmt->execute();

        return $stmt->affected_rows > 0;
    }
}

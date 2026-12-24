// OrdineRepository.php
<?php

class OrdineRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function aggiornaStato(int $idOrdine, string $nuovoStato): bool
    {
        $sql = "UPDATE ordine SET stato = ? WHERE id_ordine = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('si', $nuovoStato, $idOrdine);
        $stmt->execute();

        // affected_rows è 0 sia se l'id non esiste sia se era già in quello stato;
        // con un controllo veloce distinguiamo i due casi o usiamo solo affected_rows
        $aggiornato = $stmt->affected_rows > 0;
        $stmt->close();

        return $aggiornato;
    }

    public function esiste(int $idOrdine): bool
    {
        $sql = "SELECT 1 FROM ordine WHERE id_ordine = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $idOrdine);
        $stmt->execute();
        $stmt->store_result();
        $esiste = $stmt->num_rows > 0;
        $stmt->close();

        return $esiste;
    }

    public function getOrdiniProntiEConsegnati(): array
    {
        $sql = "SELECT
                    o.id_ordine,
                    o.stato,
                    o.data_ora,
                    do.id_prodotto,
                    p.nome AS nome_prodotto,
                    do.quantita
                FROM ordine o
                LEFT JOIN dettaglio_ordine do ON o.id_ordine = do.id_ordine
                LEFT JOIN prodotto p ON do.id_prodotto = p.id_prodotto
                WHERE o.stato IN ('pronto', 'consegnato')
                ORDER BY o.id_ordine ASC";
        $result = $this->db->query($sql);
        $rows = $result->fetch_all(MYSQLI_ASSOC);
        $ordini = [];
        foreach ($rows as $row) {
            $id = (int) $row['id_ordine'];
            if (!isset($ordini[$id])) {
                $ordini[$id] = [
                    'id_ordine' => $id,
                    'stato' => $row['stato'],
                    'data_ora' => $row['data_ora'],
                    'prodotti' => [],
                ];
            }
            if ($row['id_prodotto'] !== null) {
                $ordini[$id]['prodotti'][] = [
                    'id_prodotto' => (int) $row['id_prodotto'],
                    'nome' => $row['nome_prodotto'],
                    'quantita' => (int) $row['quantita'],
                ];
            }
        }
        return array_values($ordini);
    }
}
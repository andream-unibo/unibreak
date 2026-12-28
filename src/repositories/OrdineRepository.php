<?php

class OrdineRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function segnaDaConsegnare(int $idOrdine): bool
    {
        return $this->aggiornaStato($idOrdine, 'pronto');
    }

    public function segnaConsegnato(int $idOrdine): bool
    {
        return $this->aggiornaStato($idOrdine, 'consegnato');
    }

    private function aggiornaStato(int $idOrdine, string $nuovoStato): bool
    {
        $sql = "UPDATE ordine SET stato = ? WHERE id_ordine = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('si', $nuovoStato, $idOrdine);
        $stmt->execute();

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

    public function getOrdiniInPreparazione(): array
    {
        return $this->getOrdiniPerStato('in preparazione');
    }

    public function getOrdiniDaConsegnare(): array
    {
        return $this->getOrdiniPerStato('pronto');
    }

    private function getOrdiniPerStato(string $stato): array
    {
        $sql = "SELECT
                    o.id_ordine,
                    o.stato,
                    o.data_ora_ordine,
                    o.ora_ritiro,
                    o.nome_ritiro,
                    op.id_prodotto,
                    p.nome AS nome_prodotto,
                    op.qta AS quantita
                FROM ordine o
                LEFT JOIN ordine_prodotto op ON o.id_ordine = op.id_ordine
                LEFT JOIN prodotto p ON op.id_prodotto = p.id_prodotto
                WHERE o.stato = ?
                ORDER BY o.id_ordine ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('s', $stato);
        $stmt->execute();
        $result = $stmt->get_result();
        $rows = $result->fetch_all(MYSQLI_ASSOC);
        $stmt->close();

        $ordini = [];
        foreach ($rows as $row) {
            $id = (int) $row['id_ordine'];
            if (!isset($ordini[$id])) {
                $ordini[$id] = [
                    'id_ordine' => $id,
                    'stato' => $row['stato'],
                    'data_ora' => $row['data_ora_ordine'],
                    'ora_ritiro' => $row['ora_ritiro'],
                    'nome_ritiro' => $row['nome_ritiro'],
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

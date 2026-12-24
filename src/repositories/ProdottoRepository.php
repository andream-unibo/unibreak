<?php

class ProdottoRepository
{
    private $db;

    public function __construct($db)
    {
        $this->db = $db;
    }

    public function getAll()
    {
        $sql = "SELECT * FROM prodotto";
        $stmt = $this->db->query($sql);
        return $stmt->fetch_All(MYSQLI_ASSOC);
    }

    public function increment($idProdotto, $delta)
    {
        $sql = "UPDATE prodotto
                SET quantita_disponibile = quantita_disponibile + ?
                WHERE id_prodotto = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('ii', $delta, $idProdotto);
        $stmt->execute();
        $aggiornato = $stmt->affected_rows > 0;
        $stmt->close();
        return $aggiornato;
    }

    public function rimuoviNovita(int $idProdotto): bool
    {
        $sql = "UPDATE prodotto
                SET is_novita = 0
                WHERE id_prodotto = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $idProdotto);
        $stmt->execute();
        $aggiornato = $stmt->affected_rows > 0;
        $stmt->close();
        return $aggiornato;
    }

    public function getNovita(): array
    {
        $sql = "SELECT *
                FROM prodotto
                WHERE novita_fino_a IS NOT NULL AND novita_fino_a >= CURDATE()";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function creaProdotto(array $dati, array $idCategorie): int
    {
        $this->db->begin_transaction();
        try {
            // 1. Inserimento del prodotto
            $sqlProdotto = "INSERT INTO prodotto (nome, prezzo_base, quantita_disponibile, novita_fino_a, percorso_immagine)
                            VALUES (?, ?, ?, ?, ?)";
            $stmtProdotto = $this->db->prepare($sqlProdotto);
            $nome = $dati['nome'];
            $prezzoBase = (float) $dati['prezzo_base'];
            $quantita = (int) $dati['quantita_disponibile'];
            $novita = $dati['novita']; // stringa 'YYYY-MM-DD' oppure null
            $percorsoImmagine = $dati['percorso_immagine']; // stringa o null
            $stmtProdotto->bind_param('sdiss', $nome, $prezzoBase, $quantita, $novita, $percorsoImmagine);
            $stmtProdotto->execute();
            $idProdotto = (int) $this->db->insert_id;
            $stmtProdotto->close();
            // 2. Inserimento delle categorie nella tabella ponte prodotto_categoria
            if (!empty($idCategorie)) {
                $sqlCat = "INSERT INTO prodotto_categoria (id_prodotto, id_categoria) VALUES (?, ?)";
                $stmtCat = $this->db->prepare($sqlCat);
                foreach ($idCategorie as $idCategoria) {
                    $idCatInt = (int) $idCategoria;
                    $stmtCat->bind_param('ii', $idProdotto, $idCatInt);
                    $stmtCat->execute();
                }
                $stmtCat->close();
            }
            $this->db->commit();
            return $idProdotto;
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    public function eliminaProdotto(int $idProdotto): array
    {
        $this->db->begin_transaction();
        try {
            // 1. Controlla se il prodotto esiste e recupera il percorso immagine
            $sqlSelect = "SELECT percorso_immagine FROM prodotto WHERE id_prodotto = ?";
            $stmtSelect = $this->db->prepare($sqlSelect);
            $stmtSelect->bind_param('i', $idProdotto);
            $stmtSelect->execute();
            $result = $stmtSelect->get_result();
            $row = $result->fetch_assoc();
            $stmtSelect->close();
            if (!$row) {
                $this->db->rollback();
                return ['eliminato' => false, 'percorso_immagine' => null];
            }
            $sqlCat = "DELETE FROM prodotto_categoria WHERE id_prodotto = ?";
            $stmtCat = $this->db->prepare($sqlCat);
            $stmtCat->bind_param('i', $idProdotto);
            $stmtCat->execute();
            $stmtCat->close();
            $sqlDelete = "DELETE FROM prodotto WHERE id_prodotto = ?";
            $stmtDelete = $this->db->prepare($sqlDelete);
            $stmtDelete->bind_param('i', $idProdotto);
            $stmtDelete->execute();
            $stmtDelete->close();
            $this->db->commit();
            return [
                'eliminato' => true,
                'percorso_immagine' => $row['percorso_immagine'],
            ];
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }
    // applica sconti, 
    // seleziona le categorie. 
    
    // chiedi se il menu può farlo un altro

    // fare che aggiorni stato ordini da fare e consegnato.

    // forse: pordotti disabilitabili

}
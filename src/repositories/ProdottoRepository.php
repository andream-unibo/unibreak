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
    // aggiungere prodotti, 
    // elimina, 
    // applica sconti, 
    // toglie il flag novità d

    // forse: pordotti disabilitabili

}
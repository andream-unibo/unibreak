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

    public function getAllCompleate() {
        $sql = "SELECT
                p.*,
                c.id_categoria,
                c.nome AS nome_categoria,
                s.id_sconto,
                s.percentuale,
                s.data_inizio,
                s.data_fine
            FROM prodotto p
            LEFT JOIN prodotto_categoria pc ON p.id_prodotto = pc.id_prodotto
            LEFT JOIN categoria c ON pc.id_categoria = c.id_categoria
            LEFT JOIN prodotto_sconto ps ON p.id_prodotto = ps.id_prodotto
            LEFT JOIN sconto s ON ps.id_sconto = s.id_sconto
            ORDER BY p.id_prodotto ASC";
        $stmt = $this->db->query($sql);
        return $stmt->fetch_all(MYSQLI_ASSOC);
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

    public function getCategory(): array
    {
        $sql = "SELECT *
                FROM categoria";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }
    public function creaScontoEAssocia(array $dati, array $idProdotti): int
    {
        $this->db->begin_transaction();
        try {
            $sqlSconto = "INSERT INTO sconto (percentuale, data_inizio, data_fine)
                          VALUES (?, ?, ?)";
            $stmtSconto = $this->db->prepare($sqlSconto);
            $percentuale = (float) $dati['percentuale'];
            $dataInizio = $dati['data_inizio'];
            $dataFine = $dati['data_fine'];
            $stmtSconto->bind_param('dss', $percentuale, $dataInizio, $dataFine);
            $stmtSconto->execute();
            $idSconto = (int) $this->db->insert_id;
            $stmtSconto->close();
            if (!empty($idProdotti)) {
                $sqlAssoc = "INSERT INTO prodotto_sconto (id_prodotto, id_sconto)
                            VALUES (?, ?)";
                $stmtAssoc = $this->db->prepare($sqlAssoc);
                foreach ($idProdotti as $idProdotto) {
                    $idProdInt = (int) $idProdotto;
                    $stmtAssoc->bind_param('ii', $idProdInt, $idSconto);
                    $stmtAssoc->execute();
                }
                $stmtAssoc->close();
            }
            $this->db->commit();
            return $idSconto;
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

}
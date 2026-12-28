<?php
class ProductRepository {
    private mysqli $db;

    public function __construct(mysqli $db) {
        $this->db = $db;
    }

    public function getAvailableProducts(): array {
        $sql = "
            SELECT 
                p.id_prodotto,
                p.nome,
                p.prezzo_base,
                p.quantita_disponibile,
                p.is_novita,
                p.percorso_immagine,
                c.id_categoria,
                c.nome AS category_name,
                s.percentuale AS discount_percentage
            FROM prodotto p
            LEFT JOIN prodotto_categoria pc ON p.id_prodotto = pc.id_prodotto
            LEFT JOIN categoria c ON pc.id_categoria = c.id_categoria
            LEFT JOIN sconto s 
                ON p.id_prodotto = s.id_prodotto 
                AND CURDATE() BETWEEN s.data_inizio AND s.data_fine
            WHERE p.quantita_disponibile > 0
            ORDER BY c.nome, p.nome
        ";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function getAll(): array {
        $sql = "SELECT * FROM prodotto";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function getAllCompleate(): array {
        $sql = "SELECT
                    p.*,
                    GROUP_CONCAT(DISTINCT c.nome ORDER BY c.nome) AS categorie,
                    s.percentuale,
                    s.data_inizio,
                    s.data_fine
                FROM prodotto p
                LEFT JOIN prodotto_categoria pc ON p.id_prodotto = pc.id_prodotto
                LEFT JOIN categoria c ON pc.id_categoria = c.id_categoria
                LEFT JOIN (
                    SELECT id_prodotto, percentuale, data_inizio, data_fine
                    FROM sconto
                    WHERE data_fine >= CURDATE()
                ) s ON p.id_prodotto = s.id_prodotto
                GROUP BY p.id_prodotto;";

        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function increment(int $idProdotto, int $delta, int $idGestore): bool {
        $this->db->begin_transaction();

        try {
            // 1. Aggiorna la quantità disponibile del prodotto
            $sqlUpdate = "UPDATE prodotto
                        SET quantita_disponibile = quantita_disponibile + ?
                        WHERE id_prodotto = ?";
            $stmtUpdate = $this->db->prepare($sqlUpdate);
            $stmtUpdate->bind_param('ii', $delta, $idProdotto);
            $stmtUpdate->execute();
            $aggiornato = $stmtUpdate->affected_rows > 0;
            $stmtUpdate->close();

            if (!$aggiornato) {
                // Prodotto inesistente o nessuna modifica effettuata
                $this->db->rollback();
                return false;
            }

            // 2. Registra il refill nella tabella storica (data_ora usa DEFAULT CURRENT_TIMESTAMP)
            $sqlRefill = "INSERT INTO refill (quantita, data_ora, id_gestore, id_prodotto)
                          VALUES (?, NOW(), ?, ?)";
            $stmtRefill = $this->db->prepare($sqlRefill);
            $stmtRefill->bind_param('iii', $delta, $idGestore, $idProdotto);
            $stmtRefill->execute();
            $stmtRefill->close();

            // 3. Conferma entrambe le operazioni
            $this->db->commit();
            return true;

        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    public function getNovita(): array {
        $sql = "SELECT *
                FROM prodotto
                WHERE novita_fino_a IS NOT NULL AND novita_fino_a >= CURDATE()";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function creaProdotto(array $dati, array $idCategorie, int $idGestore): int {
        $this->db->begin_transaction();
        try {
            // 1. Inserimento del prodotto (novita_fino_a calcolata direttamente da SQL)
            $sqlProdotto = "INSERT INTO prodotto (nome, prezzo_base, quantita_disponibile, novita_fino_a, percorso_immagine, id_gestore)
                            VALUES (?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 30 DAY), ?, ?)";
            $stmtProdotto = $this->db->prepare($sqlProdotto);

            $nome = $dati['nome'];
            $prezzoBase = (float) $dati['prezzo_base'];
            $quantita = (int) $dati['quantita_disponibile'];
            $percorsoImmagine = $dati['percorso_immagine']; // stringa o null

            $stmtProdotto->bind_param('sdisi', $nome, $prezzoBase, $quantita, $percorsoImmagine, $idGestore);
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

    public function getCategory(): array {
        $sql = "SELECT *
                FROM categoria";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function creaSconto(int $idProdotto, float $percentuale, string $dataInizio, string $dataFine, int $idGestore): int {
        $sql = "INSERT INTO sconto (percentuale, data_inizio, data_fine, id_prodotto, id_gestore)
            VALUES (?, ?, ?, ?, ?)";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('dssii', $percentuale, $dataInizio, $dataFine, $idProdotto, $idGestore);
        $stmt->execute();
        $idInserito = $stmt->insert_id;
        $stmt->close();
        return $idInserito;
    }
}
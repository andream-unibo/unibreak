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
}
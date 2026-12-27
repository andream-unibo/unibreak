<?php
class MenuRepository {
    private PDO $db;

    public function __construct(PDO $db) {
        $this->db = $db;
    }

    public function getCompleteMenus(): array {
        $sql = "
            SELECT 
                m.id_menu,
                m.nome AS menu_name,
                m.prezzo_menu,
                m.percorso_immagine1,
                p.id_prodotto,
                p.nome AS product_name
            FROM menu m
            JOIN menu_prodotto mp ON m.id_menu = mp.id_menu
            JOIN prodotto p ON mp.id_prodotto = p.id_prodotto
            ORDER BY m.id_menu, p.nome
        ";
        $stmt = $this->db->query($sql);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
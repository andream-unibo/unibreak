<?php
class CategoryRepository {
    private PDO $db;

    public function __construct(PDO $db) {
        $this->db = $db;
    }

    public function getAllCategories(): array {
        $stmt = $this->db->query("SELECT id_categoria, nome FROM categoria ORDER BY nome");
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
<?php
class CategoryRepository {
    private mysqli $db;

    public function __construct(mysqli $db) {
        $this->db = $db;
    }

    public function getAllCategories(): array {
        $result = $this->db->query("SELECT id_categoria, nome FROM categoria ORDER BY nome");
        return $result->fetch_all(MYSQLI_ASSOC);
    }
}
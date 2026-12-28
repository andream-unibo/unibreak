<?php

class CategoryRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function getAllCategories(): array
    {
        $result = $this->db->query("SELECT category_id, name FROM category ORDER BY name");
        return $result->fetch_all(MYSQLI_ASSOC);
    }
}

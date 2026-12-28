<?php

class MenuRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function getCompleteMenus(): array
    {
        $sql = "
            SELECT
                m.menu_id,
                m.name AS menu_name,
                m.menu_price,
                p.product_id,
                p.name AS product_name
            FROM menu m
            JOIN menu_product mp ON m.menu_id = mp.menu_id
            JOIN product p ON mp.product_id = p.product_id
            ORDER BY m.menu_id, p.name
        ";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }
}

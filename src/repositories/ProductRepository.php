<?php

class ProductRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function getAvailableProducts(): array
    {
        $sql = "
            SELECT
                p.product_id,
                p.name,
                p.base_price,
                p.available_quantity,
                p.new_until,
                p.image_path,
                c.category_id,
                c.name AS category_name,
                d.percentage AS discount_percentage
            FROM product p
            LEFT JOIN product_category pc ON p.product_id = pc.product_id
            LEFT JOIN category c ON pc.category_id = c.category_id
            LEFT JOIN discount d
                ON p.product_id = d.product_id
                AND CURDATE() BETWEEN d.start_date AND d.end_date
            WHERE p.available_quantity > 0
            ORDER BY c.name, p.name
        ";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function getAll(): array
    {
        $sql = "SELECT * FROM product";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function getAllComplete(): array
    {
        $sql = "SELECT
                    p.*,
                    GROUP_CONCAT(DISTINCT c.name ORDER BY c.name) AS categories,
                    d.percentage,
                    d.start_date,
                    d.end_date
                FROM product p
                LEFT JOIN product_category pc ON p.product_id = pc.product_id
                LEFT JOIN category c ON pc.category_id = c.category_id
                LEFT JOIN (
                    SELECT product_id, percentage, start_date, end_date
                    FROM discount
                    WHERE end_date >= CURDATE()
                ) d ON p.product_id = d.product_id
                GROUP BY p.product_id";

        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function increment(int $productId, int $delta, int $managerId): bool
    {
        $this->db->begin_transaction();

        try {
            $sqlUpdate = "UPDATE product
                          SET available_quantity = available_quantity + ?
                          WHERE product_id = ?";
            $stmtUpdate = $this->db->prepare($sqlUpdate);
            $stmtUpdate->bind_param('ii', $delta, $productId);
            $stmtUpdate->execute();
            $updated = $stmtUpdate->affected_rows > 0;
            $stmtUpdate->close();

            if (!$updated) {
                $this->db->rollback();
                return false;
            }

            $sqlRefill = "INSERT INTO refill (quantity, created_at, manager_id, product_id)
                          VALUES (?, NOW(), ?, ?)";
            $stmtRefill = $this->db->prepare($sqlRefill);
            $stmtRefill->bind_param('iii', $delta, $managerId, $productId);
            $stmtRefill->execute();
            $stmtRefill->close();

            $this->db->commit();
            return true;
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    public function getNew(): array
    {
        $sql = "SELECT *
                FROM product
                WHERE new_until IS NOT NULL AND new_until >= CURDATE()";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function createProduct(array $data, array $categoryIds, int $managerId): int
    {
        $this->db->begin_transaction();
        try {
            $sqlProduct = "INSERT INTO product (name, base_price, available_quantity, new_until, image_path, manager_id)
                           VALUES (?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 30 DAY), ?, ?)";
            $stmtProduct = $this->db->prepare($sqlProduct);

            $name = $data['name'];
            $basePrice = (float) $data['base_price'];
            $quantity = (int) $data['available_quantity'];
            $imagePath = $data['image_path'];

            $stmtProduct->bind_param('sdisi', $name, $basePrice, $quantity, $imagePath, $managerId);
            $stmtProduct->execute();
            $productId = (int) $this->db->insert_id;
            $stmtProduct->close();

            if (!empty($categoryIds)) {
                $sqlCat = "INSERT INTO product_category (product_id, category_id) VALUES (?, ?)";
                $stmtCat = $this->db->prepare($sqlCat);
                foreach ($categoryIds as $categoryId) {
                    $catIdInt = (int) $categoryId;
                    $stmtCat->bind_param('ii', $productId, $catIdInt);
                    $stmtCat->execute();
                }
                $stmtCat->close();
            }

            $this->db->commit();
            return $productId;
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    public function getCategory(): array
    {
        $sql = "SELECT * FROM category";
        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function createDiscount(int $productId, float $percentage, string $startDate, string $endDate, int $managerId): int
    {
        $sql = "INSERT INTO discount (percentage, start_date, end_date, product_id, manager_id)
                VALUES (?, ?, ?, ?, ?)";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('dssii', $percentage, $startDate, $endDate, $productId, $managerId);
        $stmt->execute();
        $insertedId = $stmt->insert_id;
        $stmt->close();
        return $insertedId;
    }
}

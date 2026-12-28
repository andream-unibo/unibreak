<?php

class ProductController
{
    private ProductRepository $productRepository;

    public function __construct(mysqli $db)
    {
        $this->productRepository = new ProductRepository($db);
    }

    public function getProducts(): void
    {
        try {
            $rows = $this->productRepository->getAvailableProducts();

            $products = array_map(function ($row) {
                $basePrice = (float) $row['base_price'];
                $discount = isset($row['discount_percentage']) ? (float) $row['discount_percentage'] : 0.0;
                $finalPrice = $discount > 0
                    ? round($basePrice * (1 - $discount / 100), 2)
                    : $basePrice;

                $row['base_price'] = $basePrice;
                $row['discount_percentage'] = $discount;
                $row['final_price'] = $finalPrice;
                return $row;
            }, $rows);

            ResponseHelper::json($products, 200);
        } catch (Throwable $e) {
            ResponseHelper::json(['error' => 'Failed to load products'], 500);
        }
    }

    public function getAll(): void
    {
        try {
            $products = $this->productRepository->getAll();
            ResponseHelper::json($products, 200);
        } catch (Exception $e) {
            ResponseHelper::error('Error while fetching products', 500);
        }
    }

    public function getAllComplete(): void
    {
        try {
            $completeProducts = $this->productRepository->getAllComplete();
            ResponseHelper::json($completeProducts, 200);
        } catch (Exception $e) {
            ResponseHelper::error('Error while fetching products', 500);
        }
    }

    public function increment(int $productId, int $delta): void
    {
        if ($delta <= 0) {
            ResponseHelper::error('Quantity must be a positive integer', 400);
            return;
        }
        $managerId = (int) ($_SESSION['manager_id'] ?? 1);
        $updated = $this->productRepository->increment($productId, $delta, $managerId);
        if (!$updated) {
            ResponseHelper::error('Product not found', 404);
            return;
        }
        ResponseHelper::json([
            'message'    => 'Quantity updated successfully',
            'product_id' => $productId,
            'delta'      => $delta,
        ], 200);
    }

    public function getNew(): void
    {
        $products = $this->productRepository->getNew();
        ResponseHelper::json($products, 200);
    }

    public function create(): void
    {
        $name = trim($_POST['name'] ?? '');
        $basePrice = $_POST['base_price'] ?? null;
        $quantity = $_POST['available_quantity'] ?? 0;
        $categories = $_POST['categories'] ?? [];

        if ($name === '' || $basePrice === null || !is_numeric($basePrice) || (float) $basePrice < 0) {
            ResponseHelper::error('Valid "name" and "base_price" fields are required', 400);
            return;
        }
        if (!is_numeric($quantity) || (int) $quantity < 0) {
            ResponseHelper::error('"available_quantity" must be an integer >= 0', 400);
            return;
        }
        if (is_string($categories)) {
            $categories = array_filter(array_map('trim', explode(',', $categories)), 'strlen');
        }
        if (!is_array($categories) || empty($categories)) {
            ResponseHelper::error('You must specify at least one category', 400);
            return;
        }

        $imagePath = null;
        if (isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE) {
            if ($_FILES['image']['error'] !== UPLOAD_ERR_OK) {
                ResponseHelper::error('Error uploading image', 400);
                return;
            }
            $allowedTypes = [
                'image/jpeg' => 'jpg',
                'image/png'  => 'png',
                'image/webp' => 'webp',
            ];
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            $mimeType = finfo_file($finfo, $_FILES['image']['tmp_name']);
            finfo_close($finfo);
            if (!isset($allowedTypes[$mimeType])) {
                ResponseHelper::error('Unsupported image format (use JPG, PNG or WebP)', 400);
                return;
            }
            $uploadDir = __DIR__ . '/../uploads/products/';
            if (!is_dir($uploadDir) && !mkdir($uploadDir, 0775, true)) {
                ResponseHelper::error('Failed to create upload directory', 500);
                return;
            }
            $fileName = uniqid('prod_', true) . '.' . $allowedTypes[$mimeType];
            $destination = $uploadDir . $fileName;
            if (!move_uploaded_file($_FILES['image']['tmp_name'], $destination)) {
                ResponseHelper::error('Failed to save image', 500);
                return;
            }
            $imagePath = 'uploads/products/' . $fileName;
        }

        try {
            $managerId = (int) ($_SESSION['manager_id'] ?? 1);
            $productId = $this->productRepository->createProduct([
                'name'               => $name,
                'base_price'         => (float) $basePrice,
                'available_quantity' => (int) $quantity,
                'image_path'         => $imagePath,
            ], $categories, $managerId);

            ResponseHelper::json([
                'message'    => 'Product created successfully',
                'product_id' => $productId,
                'image_path' => $imagePath,
            ], 201);
        } catch (mysqli_sql_exception $e) {
            if ($imagePath !== null && file_exists(__DIR__ . '/../' . $imagePath)) {
                unlink(__DIR__ . '/../' . $imagePath);
            }
            ResponseHelper::error('DB Error: ' . $e->getMessage(), 400);
        }
    }

    public function getCategory(): void
    {
        $categories = $this->productRepository->getCategory();
        ResponseHelper::json($categories, 200);
    }

    public function createDiscount(): void
    {
        $data = json_decode(file_get_contents('php://input'), true);

        $productId  = isset($data['product_id']) ? (int) $data['product_id'] : 0;
        $percentage = $data['percentage'] ?? null;
        $startDate  = $data['start_date'] ?? null;
        $endDate    = $data['end_date'] ?? null;

        if ($productId <= 0) {
            ResponseHelper::error('You must specify a valid product_id', 400);
            return;
        }

        if ($percentage === null || $percentage <= 0 || $percentage > 100 || empty($startDate) || empty($endDate)) {
            ResponseHelper::error('Invalid or incomplete discount data', 400);
            return;
        }

        if ($startDate > $endDate) {
            ResponseHelper::error('Start date cannot be after end date', 400);
            return;
        }

        $managerId = (int) ($_SESSION['manager_id'] ?? 1);
        $discountId = $this->productRepository->createDiscount($productId, $percentage, $startDate, $endDate, $managerId);
        ResponseHelper::json(['discount_id' => $discountId], 201);
    }
}

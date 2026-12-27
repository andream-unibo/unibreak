<?php

class ProductController {
    private ProductRepository $productRepository;

    public function __construct(mysqli $db) {
        $this->productRepository = new ProductRepository($db);
    }

    public function getProducts(): void {
        try {
            $rows = $this->productRepository->getAvailableProducts();

            $products = array_map(function ($row) {
                $basePrice = (float) $row['prezzo_base'];
                $discount = isset($row['discount_percentage']) ? (float) $row['discount_percentage'] : 0.0;
                $finalPrice = $discount > 0
                    ? round($basePrice * (1 - $discount / 100), 2)
                    : $basePrice;

                $row['prezzo_base'] = $basePrice;
                $row['discount_percentage'] = $discount;
                $row['final_price'] = $finalPrice;
                return $row;
            }, $rows);

            ResponseHelper::json($products, 200);
        } catch (Throwable $e) {
            ResponseHelper::json(['error' => 'Failed to load products'], 500);
        }
    }
}
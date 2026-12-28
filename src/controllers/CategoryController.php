<?php
class CategoryController {
    private CategoryRepository $categoryRepository;

    public function __construct(mysqli $db) {
        $this->categoryRepository = new CategoryRepository($db);
    }

    public function getCategories(): void {
        try {
            $categories = $this->categoryRepository->getAllCategories();
            ResponseHelper::json($categories, 200);
        } catch (Throwable $e) {
            ResponseHelper::json(['error' => 'Failed to load categories'], 500);
        }
    }
}
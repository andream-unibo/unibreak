<?php
class MenuController {
    private MenuRepository $menuRepository;

    public function __construct(mysqli $db) {
        $this->menuRepository = new MenuRepository($db);
    }

    public function getMenus(): void {
        try {
            $rows = $this->menuRepository->getCompleteMenus();

            $menus = [];
            foreach ($rows as $row) {
                $menuId = $row['id_menu'];
                if (!isset($menus[$menuId])) {
                    $menus[$menuId] = [
                        'id_menu' => $menuId,
                        'menu_name' => $row['menu_name'],
                        'prezzo_menu' => (float) $row['prezzo_menu'],
                        'percorso_immagine1' => $row['percorso_immagine1'],
                        'products' => []
                    ];
                }
                $menus[$menuId]['products'][] = [
                    'id_prodotto' => $row['id_prodotto'],
                    'product_name' => $row['product_name']
                ];
            }

            ResponseHelper::json(array_values($menus), 200);
        } catch (Throwable $e) {
            ResponseHelper::json(['error' => 'Failed to load menus'], 500);
        }
    }
}
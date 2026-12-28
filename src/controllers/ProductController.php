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

    public function getAll(): void {
        try {
            $prodotti = $this->productRepository->getAll();
            ResponseHelper::json($prodotti, 200);
        } catch (Exception $e) {
            ResponseHelper::error('Errore durante il recupero dei prodotti', 500);
        }
    }

    public function getAllCompleate(): void {
        try {
            $prodottiCompleti = $this->productRepository->getAllCompleate();
            ResponseHelper::json($prodottiCompleti, 200);
        } catch (Exception $e) {
            ResponseHelper::error('Errore durante il recupero dei prodotti', 500);
        }
    }

    public function increment(int $idProdotto, int $delta): void {
        if ($delta <= 0) {
            ResponseHelper::error('La quantità deve essere un intero positivo', 400);
            return;
        }
        $idGestore = 1; // TODO: rimuovere quando ci sarà l'autenticazione.
        $aggiornato = $this->productRepository->increment($idProdotto, $delta, $idGestore);
        if (!$aggiornato) {
            ResponseHelper::error('Prodotto non trovato', 404);
            return;
        }
        ResponseHelper::json([
            'messaggio' => 'Quantità aggiornata con successo',
            'id_prodotto' => $idProdotto,
            'delta' => $delta
        ], 200);
    }

    public function getNovita(): void {
        $prodotti = $this->productRepository->getNovita();
        ResponseHelper::json($prodotti, 200);
    }

    public function crea(): void {
        $nome = trim($_POST['nome'] ?? '');
        $prezzoBase = $_POST['prezzo_base'] ?? null;
        $quantita = $_POST['quantita_disponibile'] ?? 0;
        $categorie = $_POST['categorie'] ?? [];
        if ($nome === '' || $prezzoBase === null || !is_numeric($prezzoBase) || (float) $prezzoBase < 0) {
            ResponseHelper::error('Campi "nome" e "prezzo_base" validi sono obbligatori', 400);
            return;
        }
        if (!is_numeric($quantita) || (int) $quantita < 0) {
            ResponseHelper::error('Il campo "quantita_disponibile" deve essere un intero >= 0', 400);
            return;
        }
        if (is_string($categorie)) {
            $categorie = array_filter(array_map('trim', explode(',', $categorie)), 'strlen');
        }
        if (!is_array($categorie) || empty($categorie)) {
            ResponseHelper::error('Devi specificare almeno una categoria', 400);
            return;
        }
        $percorsoImmagine = null;
        if (isset($_FILES['immagine']) && $_FILES['immagine']['error'] !== UPLOAD_ERR_NO_FILE) {
            if ($_FILES['immagine']['error'] !== UPLOAD_ERR_OK) {
                ResponseHelper::error('Errore durante il caricamento dell\'immagine', 400);
                return;
            }
            $tipiConsentiti = [
                'image/jpeg' => 'jpg',
                'image/png'  => 'png',
                'image/webp' => 'webp',
            ];
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            $mimeType = finfo_file($finfo, $_FILES['immagine']['tmp_name']);
            finfo_close($finfo);
            if (!isset($tipiConsentiti[$mimeType])) {
                ResponseHelper::error('Formato immagine non consentito (usa JPG, PNG o WebP)', 400);
                return;
            }
            $uploadDir = __DIR__ . '/../uploads/prodotti/';
            if (!is_dir($uploadDir) && !mkdir($uploadDir, 0775, true)) {
                ResponseHelper::error('Impossibile creare la cartella di upload', 500);
                return;
            }
            $nomeFile = uniqid('prod_', true) . '.' . $tipiConsentiti[$mimeType];
            $destinazione = $uploadDir . $nomeFile;
            if (!move_uploaded_file($_FILES['immagine']['tmp_name'], $destinazione)) {
                ResponseHelper::error('Salvataggio dell\'immagine fallito', 500);
                return;
            }
            $percorsoImmagine = 'uploads/prodotti/' . $nomeFile;
        }

        try {
            $idGestore = 1;
            $idProdotto = $this->productRepository->creaProdotto([
                'nome' => $nome,
                'prezzo_base' => (float) $prezzoBase,
                'quantita_disponibile' => (int) $quantita,
                'percorso_immagine' => $percorsoImmagine,
            ], $categorie, $idGestore);

            ResponseHelper::json([
                'messaggio' => 'Prodotto creato con successo',
                'id_prodotto' => $idProdotto,
                'percorso_immagine' => $percorsoImmagine,
            ], 201);
        } catch (mysqli_sql_exception $e) {
            // Se il DB rifiuta l'inserimento (es. id_categoria inesistente), rimuoviamo l'immagine appena caricata
            if ($percorsoImmagine !== null && file_exists(__DIR__ . '/../' . $percorsoImmagine)) {
                unlink(__DIR__ . '/../' . $percorsoImmagine);
            }
            ResponseHelper::error('Errore DB: ' . $e->getMessage(), 400);
        }
    }

    public function getCategory(): void {
        $categorie = $this->productRepository->getCategory();
        ResponseHelper::json($categorie, 200);
    }

    public function creaSconto(): void {
        $data = json_decode(file_get_contents('php://input'), true);

        $idProdotto  = isset($data['id_prodotto']) ? (int) $data['id_prodotto'] : 0;
        $percentuale = $data['percentuale'] ?? null;
        $dataInizio  = $data['data_inizio'] ?? null;
        $dataFine    = $data['data_fine'] ?? null;

        if ($idProdotto <= 0) {
            ResponseHelper::error('Devi specificare un id_prodotto valido', 400);
            return;
        }

        if ($percentuale === null || $percentuale <= 0 || $percentuale > 100 || empty($dataInizio) || empty($dataFine)) {
            ResponseHelper::error('Dati dello sconto non validi o incompleti', 400);
            return;
        }

        if ($dataInizio > $dataFine) {
            ResponseHelper::error('La data di inizio non può essere successiva alla data di fine', 400);
            return;
        }

        $idGestore = 1; // TODO: va modificato con quello effettivo una volta loggato.
        $idSconto = $this->productRepository->creaSconto($idProdotto, $percentuale, $dataInizio, $dataFine, $idGestore);
        ResponseHelper::json(['id_sconto' => $idSconto], 201);
    }
}
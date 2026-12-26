<?php

class ProdottoController
{
    private $prodottoRepository;

    public function __construct($prodottoRepository)
    {
        $this->prodottoRepository = $prodottoRepository;
    }

    public function getAll()
    {
        try {
            $prodotti = $this->prodottoRepository->getAll();
            ResponseHelper::json($prodotti, 200);
        } catch (Exception $e) {
            ResponseHelper::error('Errore durante il recupero dei prodotti', 500);
        }
    }

    public function getAllCompleate() {
        try {
            $prodottiCompleti = $this->prodottoRepository->getAllCompleate();
            ResponseHelper::json($prodottiCompleti, 200);
        } catch (Exception $e) {
            ResponseHelper::error('Errore durante il recupero dei prodotti',500);
        }
    }

    public function increment($idProdotto, $delta)
    {
        if ($delta <= 0) {
            ResponseHelper::error('La quantità deve essere un intero positivo', 400);
            return;
        }
        $aggiornato = $this->prodottoRepository->increment($idProdotto, $delta);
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

    public function getNovita(): void
    {
        $prodotti = $this->prodottoRepository->getNovita();
        ResponseHelper::json($prodotti, 200);
    }

    public function crea(): void
    {
        $nome = trim($_POST['nome'] ?? '');
        $prezzoBase = $_POST['prezzo_base'] ?? null;
        $quantita = $_POST['quantita_disponibile'] ?? 0;
        $novita = !empty($_POST['novita']) ? trim($_POST['novita']) : null;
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
            $idProdotto = $this->prodottoRepository->creaProdotto([
                'nome' => $nome,
                'prezzo_base' => (float) $prezzoBase,
                'quantita_disponibile' => (int) $quantita,
                'novita' => $novita,
                'percorso_immagine' => $percorsoImmagine,
            ], $categorie);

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
            //ResponseHelper::error('Errore durante il salvataggio nel database (verifica gli ID categoria)', 400);
            ResponseHelper::error('Errore DB: ' . $e->getMessage(), 400);
        }
    }

    public function getCategory(): void
    {
        $categorie = $this->prodottoRepository->getCategory();
        ResponseHelper::json($categorie, 200);
    }

    public function creaSconto(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) {
            ResponseHelper::error('Body JSON non valido', 400);
            return;
        }
        $percentuale = $input['percentuale'] ?? null;
        $dataInizio = trim($input['data_inizio'] ?? '');
        $dataFine = trim($input['data_fine'] ?? '');
        $prodotti = $input['prodotti'] ?? [];
        if ($percentuale === null || !is_numeric($percentuale) || (float) $percentuale <= 0 || (float) $percentuale > 100) {
            ResponseHelper::error('La "percentuale" deve essere un numero compreso tra 0 (escluso) e 100', 400);
            return;
        }
        $dInizio = DateTime::createFromFormat('Y-m-d', $dataInizio);
        $dFine = DateTime::createFromFormat('Y-m-d', $dataFine);
        if (!$dInizio || $dInizio->format('Y-m-d') !== $dataInizio || !$dFine || $dFine->format('Y-m-d') !== $dataFine) {
            ResponseHelper::error('Le date "data_inizio" e "data_fine" devono essere nel formato YYYY-MM-DD', 400);
            return;
        }
        if ($dataFine < $dataInizio) {
            ResponseHelper::error('La "data_fine" non può essere precedente alla "data_inizio"', 400);
            return;
        }
        if (!is_array($prodotti) || empty($prodotti)) {
            ResponseHelper::error('Devi specificare almeno un ID prodotto in "prodotti"', 400);
            return;
        }
        $idProdotti = array_values(array_unique(array_map('intval', $prodotti)));
        try {
            $idSconto = $this->prodottoRepository->creaScontoEAssocia([
                'percentuale' => (float) $percentuale,
                'data_inizio' => $dataInizio,
                'data_fine' => $dataFine,
            ], $idProdotti);
            ResponseHelper::json([
                'messaggio' => 'Sconto creato e associato ai prodotti con successo',
                'id_sconto' => $idSconto,
                'prodotti_associati' => $idProdotti,
            ], 201);
        } catch (mysqli_sql_exception $e) {
            ResponseHelper::error('Errore durante il salvataggio dello sconto (verifica gli ID prodotto)', 400);
        }
    }
}
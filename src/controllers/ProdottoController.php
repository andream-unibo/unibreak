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

    public function rimuoviNovita(int $idProdotto): void
    {
        $aggiornato = $this->prodottoRepository->rimuoviNovita($idProdotto);
        if (!$aggiornato) {
            ResponseHelper::error('Prodotto non trovato o già non presente nelle novità', 404);
            return;
        }
        ResponseHelper::json([
            'messaggio' => 'Prodotto rimosso dalle novità con successo',
            'id_prodotto' => $idProdotto,
            'is_novita' => 0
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

    public function elimina(int $idProdotto): void
    {
        try {
            $esito = $this->prodottoRepository->eliminaProdotto($idProdotto);
            if (!$esito['eliminato']) {
                ResponseHelper::error('Prodotto non trovato', 404);
                return;
            }
            // Elimina il file immagine da disco solo dopo il commit sul DB
            $percorsoImmagine = $esito['percorso_immagine'];
            if ($percorsoImmagine !== null) {
                $filePath = __DIR__ . '/../' . $percorsoImmagine;
                if (is_file($filePath)) {
                    unlink($filePath);
                }
            }
            ResponseHelper::json([
                'messaggio' => 'Prodotto eliminato con successo',
                'id_prodotto' => $idProdotto,
            ], 200);
        } catch (mysqli_sql_exception $e) {
            ResponseHelper::error(
                'Impossibile eliminare il prodotto (potrebbe essere presente in ordini esistenti)',
                409
            );
        }
    }
}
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
}
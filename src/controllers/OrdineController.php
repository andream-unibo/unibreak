<?php

class OrdineController
{
    private OrdineRepository $ordineRepository;

    public function __construct(OrdineRepository $ordineRepository)
    {
        $this->ordineRepository = $ordineRepository;
    }

    public function segnaDaConsegnare(int $idOrdine): void
    {
        if (!$this->ordineRepository->esiste($idOrdine)) {
            ResponseHelper::error('Ordine non trovato', 404);
            return;
        }

        $this->ordineRepository->segnaDaConsegnare($idOrdine);

        ResponseHelper::json([
            'messaggio' => "Ordine aggiornato a 'pronto'",
            'id_ordine' => $idOrdine,
            'stato' => 'pronto',
        ], 200);
    }

    public function segnaConsegnato(int $idOrdine): void
    {
        if (!$this->ordineRepository->esiste($idOrdine)) {
            ResponseHelper::error('Ordine non trovato', 404);
            return;
        }

        $this->ordineRepository->segnaConsegnato($idOrdine);

        ResponseHelper::json([
            'messaggio' => "Ordine aggiornato a 'consegnato'",
            'id_ordine' => $idOrdine,
            'stato' => 'consegnato',
        ], 200);
    }

    public function getInPreparazione(): void
    {
        $ordini = $this->ordineRepository->getOrdiniInPreparazione();
        ResponseHelper::json($ordini, 200);
    }

    public function getDaConsegnare(): void
    {
        $ordini = $this->ordineRepository->getOrdiniDaConsegnare();
        ResponseHelper::json($ordini, 200);
    }
}
// OrdineController.php
<?php

class OrdineController
{
    private OrdineRepository $ordineRepository;

    public function __construct(OrdineRepository $ordineRepository)
    {
        $this->ordineRepository = $ordineRepository;
    }

    public function segnaPronto(int $idOrdine): void
    {
        $this->cambiaStato($idOrdine, 'pronto');
    }

    public function segnaConsegnato(int $idOrdine): void
    {
        $this->cambiaStato($idOrdine, 'consegnato');
    }

    private function cambiaStato(int $idOrdine, string $nuovoStato): void
    {
        if (!$this->ordineRepository->esiste($idOrdine)) {
            ResponseHelper::error('Ordine non trovato', 404);
            return;
        }

        $this->ordineRepository->aggiornaStato($idOrdine, $nuovoStato);

        ResponseHelper::json([
            'messaggio' => "Ordine aggiornato a '$nuovoStato'",
            'id_ordine' => $idOrdine,
            'stato' => $nuovoStato,
        ], 200);
    }

    public function getProntiEConsegnati(): void
    {
        $ordini = $this->ordineRepository->getOrdiniProntiEConsegnati();
        ResponseHelper::json($ordini, 200);
    }
}
<?php

class CardController
{
    private CardRepository $cardRepository;

    public function __construct(CardRepository $cardRepository)
    {
        $this->cardRepository = $cardRepository;
    }

    public function getCards()
    {
        $cards = $this->cardRepository->getAllCards();
        return ResponseHelper::json($cards, 200);
    }

    public function getMyCards()
    {
        if (empty($_SESSION['id_utente'])) {
            return ResponseHelper::json(['error' => 'Non autenticato'], 401);
        }

        $cards = $this->cardRepository->getUserCards((int) $_SESSION['id_utente']);
        return ResponseHelper::json($cards, 200);
    }

    public function purchaseCard(int $idTessera)
    {
        if (empty($_SESSION['id_utente'])) {
            return ResponseHelper::json(['error' => 'Non autenticato'], 401);
        }

        $card = $this->cardRepository->getCardById($idTessera);
        if (!$card) {
            return ResponseHelper::json(['error' => 'Tessera non trovata'], 404);
        }

        $purchasedId = $this->cardRepository->purchaseCard(
            (int) $_SESSION['id_utente'],
            $idTessera,
            (int) $card['numero_bollini']
        );

        return ResponseHelper::json([
            'message' => 'Tessera acquistata con successo',
            'id_tessera_acquistata' => $purchasedId
        ], 201);
    }

    public function useStamp(int $idTesseraAcquistata)
    {
        if (empty($_SESSION['id_utente'])) {
            return ResponseHelper::json(['error' => 'Non autenticato'], 401);
        }

        $card = $this->cardRepository->getPurchasedCardById($idTesseraAcquistata);
        if (!$card) {
            return ResponseHelper::json(['error' => 'Tessera acquistata non trovata'], 404);
        }

        if ((int) $card['id_utente'] !== (int) $_SESSION['id_utente']) {
            return ResponseHelper::json(['error' => 'Non autorizzato'], 403);
        }

        if ((int) $card['bollini_residui'] <= 0) {
            return ResponseHelper::json(['error' => 'Tessera già esaurita'], 400);
        }

        $this->cardRepository->useStamp($idTesseraAcquistata);
        $remaining = (int) $card['bollini_residui'] - 1;

        return ResponseHelper::json([
            'message' => $remaining === 0 ? 'Bollino utilizzato, tessera esaurita' : 'Bollino utilizzato',
            'bollini_residui' => $remaining,
            'attiva' => $remaining > 0
        ], 200);
    }
}

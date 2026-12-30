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
        if (empty($_SESSION['user_id'])) {
            return ResponseHelper::error('Not authenticated', 401);
        }

        $cards = $this->cardRepository->getUserCards((int) $_SESSION['user_id']);
        return ResponseHelper::json($cards, 200);
    }
    
    public function purchaseCard(int $cardId)
    {
        if (empty($_SESSION['user_id'])) {
            return ResponseHelper::error('Not authenticated', 401);
        }

        $card = $this->cardRepository->getCardById($cardId);
        if (!$card) {
            return ResponseHelper::error('Card not found', 404);
        }

        $result = $this->cardRepository->purchaseCard(
            (int) $_SESSION['user_id'],
            $cardId,
            (int) $card['stamp_count'],
            (float) $card['price']
        );

        if (!$result) {
            return ResponseHelper::error('Saldo insufficiente', 400);
        }

        return ResponseHelper::json([
            'message'           => 'Card purchased successfully',
            'purchased_card_id' => $result['purchased_card_id'],
            'account_balance'   => $result['account_balance'],
        ], 201);
    }

    public function useStamp(int $purchasedCardId)
    {
        if (empty($_SESSION['user_id'])) {
            return ResponseHelper::error('Not authenticated', 401);
        }

        $card = $this->cardRepository->getPurchasedCardById($purchasedCardId);
        if (!$card) {
            return ResponseHelper::error('Purchased card not found', 404);
        }

        if ((int) $card['user_id'] !== (int) $_SESSION['user_id']) {
            return ResponseHelper::error('Forbidden', 403);
        }

        if ((int) $card['remaining_stamps'] <= 0) {
            return ResponseHelper::error('Card already exhausted', 400);
        }

        $this->cardRepository->useStamp($purchasedCardId);
        $remaining = (int) $card['remaining_stamps'] - 1;

        return ResponseHelper::json([
            'message'          => $remaining === 0 ? 'Stamp used, card exhausted' : 'Stamp used',
            'remaining_stamps' => $remaining,
            'active'           => $remaining > 0,
        ], 200);
    }
}

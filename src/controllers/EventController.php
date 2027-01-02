<?php

class EventController
{
    private EventRepository $eventRepository;

    public function __construct(EventRepository $eventRepository)
    {
        $this->eventRepository = $eventRepository;
    }

    public function createEvent()
    {
        if (empty($_SESSION['user_id'])) {
            return ResponseHelper::error('Not authenticated', 401);
        }

        $userId = (int) $_SESSION['user_id'];
        $input = json_decode(file_get_contents('php://input'), true) ?? [];

        $type = strtoupper(trim((string) ($input['type'] ?? 'EVENTO')));
        if ($type === 'ALTRO') {
            $type = strtoupper(trim((string) ($input['custom_type'] ?? 'EVENTO')));
        }

        $prefix = preg_replace('/[^A-Z0-9]/', '', $type);
        if ($prefix === '') {
            $prefix = 'EVENTO';
        }
        $prefix = substr($prefix, 0, 12);

        // Estrae le 4 cifre dell'anno da qualsiasi formato inserito a mano (es. 15/03/2027 o 2027)
        $date = trim((string) ($input['date'] ?? ''));
        $year = preg_match('/\b(20\d{2})\b/', $date, $m) ? $m[1] : date('Y');

        $baseCode = $prefix . $year;
        $code = $baseCode;
        $counter = 2;

        while ($this->eventRepository->existsByCode($code)) {
            $code = $baseCode . sprintf('%02d', $counter);
            $counter++;
        }

        $this->eventRepository->createEvent($code, $userId);

        return ResponseHelper::json([
            'message' => 'Event created successfully',
            'code'    => $code,
        ], 201);
    }

    public function getMyEvents()
    {
        if (empty($_SESSION['user_id'])) {
            return ResponseHelper::error('Not authenticated', 401);
        }

        $events = $this->eventRepository->getEventsByUser((int) $_SESSION['user_id']);
        return ResponseHelper::json($events, 200);
    }

    public function getEventOrders(string $code)
    {
        if (empty($_SESSION['user_id'])) {
            return ResponseHelper::error('Not authenticated', 401);
        }

        $userId = (int) $_SESSION['user_id'];
        if (!$this->eventRepository->isOwnedByUser($code, $userId)) {
            return ResponseHelper::error('Evento non trovato', 404);
        }

        $orders = $this->eventRepository->getOrdersByEventCode($code);
        $totalSpent = array_reduce(
            $orders,
            fn(float $sum, array $o) => $sum + (float) ($o['total_price'] ?? 0),
            0.0
        );

        return ResponseHelper::json([
            'code'        => $code,
            'total_spent' => round($totalSpent, 2),
            'orders'      => $orders,
        ], 200);
    }
}
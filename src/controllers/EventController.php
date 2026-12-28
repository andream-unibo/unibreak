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

        do {
            $code = 'EVT-' . strtoupper(bin2hex(random_bytes(4)));
        } while ($this->eventRepository->existsByCode($code));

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
}

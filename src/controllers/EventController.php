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
        if (empty($_SESSION['id_utente'])) {
            return ResponseHelper::json(['error' => 'Non autenticato'], 401);
        }

        $idUtente = (int) $_SESSION['id_utente'];

        do {
            $codice = 'EVT-' . strtoupper(bin2hex(random_bytes(4)));
        } while ($this->eventRepository->existsByCode($codice));

        $this->eventRepository->createEvent($codice, $idUtente);

        return ResponseHelper::json([
            'message' => 'Evento creato con successo',
            'codice' => $codice
        ], 201);
    }

    public function getMyEvents()
    {
        if (empty($_SESSION['id_utente'])) {
            return ResponseHelper::json(['error' => 'Non autenticato'], 401);
        }

        $events = $this->eventRepository->getEventsByUser((int) $_SESSION['id_utente']);
        return ResponseHelper::json($events, 200);
    }
}

<?php

class UserController
{
    private UserRepository $userRepository;

    public function __construct(UserRepository $userRepository)
    {
        $this->userRepository = $userRepository;
    }

    public function getUsers() {
        return ResponseHelper::json($this->userRepository->getAllUsers(), 200);
    }

    public function getUser(int $id) {
        $usr = $this->userRepository->getUserById($id);
        
        if ($usr === null) {
            return ResponseHelper::json(["error" => "No user found"], 404);
        }

        return ResponseHelper::json($usr, 200);
    }

    public function createUser() {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!$input) {
            return ResponseHelper::json(['error' => 'Payload JSON non valido'], 400);
        }

        if (
            empty($input['nome']) ||
            empty($input['cognome']) ||
            empty($input['email_universitaria']) ||
            empty($input['password']) ||
            empty($input['ruolo'])
        ) {
            return ResponseHelper::json(['error' => 'Campi obbligatori mancanti'], 400);
        }

        $hashedPassword = password_hash($input['password'], PASSWORD_DEFAULT);
        $userId = $this->userRepository->createUser(
            $input['nome'],
            $input['cognome'],
            $input['email_universitaria'],
            $hashedPassword,
            $input['ruolo'],
            $input['percorso_immagine_profilo'] ?? null
        );

        return ResponseHelper::json([
            'message' => 'Utente creato con successo',
            'id_utente' => $userId
        ], 201);
    }

}
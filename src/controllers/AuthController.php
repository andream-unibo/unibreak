<?php

class AuthController
{
    private UserRepository $userRepository;

    public function __construct(UserRepository $userRepository)
    {
        $this->userRepository = $userRepository;
    }

    public function login() {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!$input || empty($input['email_universitaria']) || empty($input['password'])) {
            return ResponseHelper::json(['error' => 'Email e password sono obbligatorie'], 400);
        }

        $user = $this->userRepository->getUserByEmail($input['email_universitaria']);

        if (!$user || !password_verify($input['password'], $user['password'])) {
            return ResponseHelper::json(['error' => 'Credenziali non valide'], 401);
        }

        session_regenerate_id(true);
        $_SESSION['id_utente'] = (int) $user['id_utente'];
        $_SESSION['ruolo'] = $user['ruolo'];

        unset($user['password']);

        return ResponseHelper::json([
            'message' => 'Login effettuato con successo',
            'user' => $user
        ], 200);
    }

    public function logout() {
        $_SESSION = [];

        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                time() - 42000,
                $params['path'],
                $params['domain'],
                $params['secure'],
                $params['httponly']
            );
        }

        session_destroy();

        return ResponseHelper::json(['message' => 'Logout effettuato con successo'], 200);
    }

    public function me() {
        if (empty($_SESSION['id_utente'])) {
            return ResponseHelper::json(['error' => 'Non autenticato'], 401);
        }

        $user = $this->userRepository->getUserById((int) $_SESSION['id_utente']);

        if (!$user) {
            return ResponseHelper::json(['error' => 'Utente non trovato'], 404);
        }

        return ResponseHelper::json($user, 200);
    }
}

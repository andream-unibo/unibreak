<?php

class UserController
{
    private UserRepository $userRepository;

    public function __construct(UserRepository $userRepository)
    {
        $this->userRepository = $userRepository;
    }

    public function getUsers()
    {
        return ResponseHelper::json($this->userRepository->getAllUsers(), 200);
    }

    public function getUser(int $id)
    {
        $user = $this->userRepository->getUserById($id);

        if ($user === null) {
            return ResponseHelper::error('No user found', 404);
        }

        return ResponseHelper::json($user, 200);
    }

    public function createUser()
    {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!$input) {
            return ResponseHelper::error('Invalid JSON payload', 400);
        }

        if (
            empty($input['first_name']) ||
            empty($input['last_name']) ||
            empty($input['university_email']) ||
            empty($input['password']) ||
            empty($input['role'])
        ) {
            return ResponseHelper::error('Missing required fields', 400);
        }

        $hashedPassword = password_hash($input['password'], PASSWORD_DEFAULT);
        $userId = $this->userRepository->createUser(
            $input['first_name'],
            $input['last_name'],
            $input['university_email'],
            $hashedPassword,
            $input['role'],
            $input['profile_image_path'] ?? null
        );

        return ResponseHelper::json([
            'message' => 'User created successfully',
            'user_id' => $userId,
        ], 201);
    }

    public function rechargeBalance()
    {
        if (empty($_SESSION['user_id'])) {
            return ResponseHelper::error('Not authenticated', 401);
        }

        $input = json_decode(file_get_contents('php://input'), true);
        $amount = isset($input['amount']) ? (float) $input['amount'] : 0;

        if ($amount <= 0 || $amount > 500) {
            return ResponseHelper::error('Importo di ricarica non valido (max € 500,00).', 400);
        }

        $newBalance = $this->userRepository->rechargeBalance((int) $_SESSION['user_id'], $amount);
        if ($newBalance === null) {
            return ResponseHelper::error('User not found', 404);
        }

        return ResponseHelper::json([
            'message'         => 'Ricarica completata',
            'account_balance' => $newBalance,
        ], 200);
    }
    
    public function uploadProfileImage()
    {
        if (empty($_SESSION['user_id'])) {
            return ResponseHelper::error('Not authenticated', 401);
        }

        if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
            return ResponseHelper::error('Nessun file valido caricato.', 400);
        }

        $file = $_FILES['image'];
        if ($file['size'] > 2 * 1024 * 1024) {
            return ResponseHelper::error('L\'immagine supera il limite di 2 MB.', 400);
        }

        $info = @getimagesize($file['tmp_name']);
        $mime = $info['mime'] ?? '';
        $allowed = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
        ];

        if (!isset($allowed[$mime])) {
            return ResponseHelper::error('Formato non supportato. Usa JPG, PNG o WebP.', 400);
        }

        $userId = (int) $_SESSION['user_id'];
        $uploadDir = __DIR__ . '/../img/profiles';
        if (!is_dir($uploadDir) && !@mkdir($uploadDir, 0775, true)) {
            return ResponseHelper::error('Impossibile creare la cartella img/profiles (controlla i permessi).', 500);
        }

        $filename = 'user_' . $userId . '_' . time() . '.' . $allowed[$mime];
        $destination = $uploadDir . '/' . $filename;

        if (!@move_uploaded_file($file['tmp_name'], $destination)) {
            return ResponseHelper::error('Impossibile salvare il file in ' . $uploadDir, 500);
        }

        $publicPath = '/img/profiles/' . $filename;
        $this->userRepository->updateProfileImage($userId, $publicPath);

        return ResponseHelper::json([
            'message'            => 'Foto profilo aggiornata',
            'profile_image_path' => $publicPath,
        ], 200);
    }
}

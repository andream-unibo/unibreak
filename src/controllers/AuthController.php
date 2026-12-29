<?php

class AuthController
{
    private UserRepository $userRepository;

    public function __construct(UserRepository $userRepository)
    {
        $this->userRepository = $userRepository;
    }

    public function login()
    {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!$input || empty($input['university_email']) || empty($input['password'])) {
            return ResponseHelper::error('Email and password are required', 400);
        }

        $email = $input['university_email'];
        $password = $input['password'];

        $user = $this->userRepository->getUserByEmail($email);

        if (!$user || !password_verify($password, $user['password'])) {
            return ResponseHelper::error('Invalid credentials', 401);
        }

        session_regenerate_id(true);
        unset($_SESSION['manager_id']);
        $_SESSION['user_id'] = (int) $user['user_id'];
        $_SESSION['role'] = $user['role'];

        unset($user['password']);

        return ResponseHelper::json([
            'message' => 'Login successful',
            'user'    => $user,
        ], 200);
    }

    public function managerLogin()
    {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!$input || empty($input['name']) || empty($input['password'])) {
            return ResponseHelper::error('Manager name and password are required', 400);
        }

        $manager = $this->userRepository->getManagerByName($input['name']);

        if (!$manager || !password_verify($input['password'], $manager['credentials'])) {
            return ResponseHelper::error('Invalid credentials', 401);
        }

        session_regenerate_id(true);
        unset($_SESSION['user_id']);
        $_SESSION['manager_id'] = (int) $manager['manager_id'];
        $_SESSION['role'] = 'manager';

        return ResponseHelper::json([
            'message' => 'Manager login successful',
            'user'    => [
                'manager_id' => (int) $manager['manager_id'],
                'name'       => $manager['name'],
                'role'       => 'manager',
            ],
        ], 200);
    }

    public function logout()
    {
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

        return ResponseHelper::json(['message' => 'Logout successful'], 200);
    }

    public function me()
    {
        if (!empty($_SESSION['manager_id']) && ($_SESSION['role'] ?? '') === 'manager') {
            $manager = $this->userRepository->getManagerById((int) $_SESSION['manager_id']);
            if (!$manager) {
                return ResponseHelper::error('Manager not found', 404);
            }
            return ResponseHelper::json([
                'manager_id' => (int) $manager['manager_id'],
                'name'       => $manager['name'],
                'role'       => 'manager',
            ], 200);
        }

        if (empty($_SESSION['user_id'])) {
            return ResponseHelper::error('Not authenticated', 401);
        }

        $user = $this->userRepository->getUserById((int) $_SESSION['user_id']);

        if (!$user) {
            return ResponseHelper::error('User not found', 404);
        }

        return ResponseHelper::json($user, 200);
    }
}

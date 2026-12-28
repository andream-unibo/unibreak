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
}

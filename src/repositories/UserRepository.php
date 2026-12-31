<?php

class UserRepository
{
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function createUser(
        string $firstName,
        string $lastName,
        string $universityEmail,
        string $password,
        string $role,
        ?string $profileImagePath = null
    ): int {
        $sql = "INSERT INTO user (first_name, last_name, university_email, password, role, account_balance, profile_image_path)
                VALUES (?, ?, ?, ?, ?, ?, ?)";

        $accountBalance = 0.0;
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param(
            'sssssds',
            $firstName,
            $lastName,
            $universityEmail,
            $password,
            $role,
            $accountBalance,
            $profileImagePath
        );
        $stmt->execute();

        return (int) $this->db->insert_id;
    }

    public function getAllUsers(): array
    {
        $sql = "SELECT user_id, first_name, last_name, university_email, role, account_balance, profile_image_path
                FROM user
                ORDER BY last_name, first_name";

        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function getUserById(int $id): ?array
    {
        $sql = "SELECT user_id, first_name, last_name, university_email, role, account_balance, profile_image_path
                FROM user
                WHERE user_id = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $id);
        $stmt->execute();

        $user = $stmt->get_result()->fetch_assoc();
        return $user ?: null;
    }

    public function getUserByEmail(string $email): ?array
    {
        $sql = "SELECT user_id, first_name, last_name, university_email, password, role, account_balance, profile_image_path
                FROM user
                WHERE university_email = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('s', $email);
        $stmt->execute();

        $user = $stmt->get_result()->fetch_assoc();
        return $user ?: null;
    }

    public function getManagerByName(string $name): ?array
    {
        $sql = "SELECT manager_id, name, credentials
                FROM manager
                WHERE name = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('s', $name);
        $stmt->execute();

        $manager = $stmt->get_result()->fetch_assoc();
        return $manager ?: null;
    }

    public function getManagerById(int $id): ?array
    {
        $sql = "SELECT manager_id, name
                FROM manager
                WHERE manager_id = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $id);
        $stmt->execute();

        $manager = $stmt->get_result()->fetch_assoc();
        return $manager ?: null;
    }

    public function rechargeBalance(int $userId, float $amount): ?float
    {
        $this->db->begin_transaction();

        try {
            $stmt = $this->db->prepare("SELECT account_balance FROM user WHERE user_id = ? FOR UPDATE");
            $stmt->bind_param('i', $userId);
            $stmt->execute();
            $user = $stmt->get_result()->fetch_assoc();

            if (!$user) {
                $this->db->rollback();
                return null;
            }

            $stmt = $this->db->prepare("UPDATE user SET account_balance = account_balance + ? WHERE user_id = ?");
            $stmt->bind_param('di', $amount, $userId);
            $stmt->execute();

            $newBalance = round((float) $user['account_balance'] + $amount, 2);
            $this->db->commit();

            return $newBalance;
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    public function updateProfileImage(int $userId, string $imagePath): bool
    {
        $sql = "UPDATE user SET profile_image_path = ? WHERE user_id = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('si', $imagePath, $userId);
        $stmt->execute();

        return $stmt->affected_rows >= 0;
    }
}

<?php

class UserRepository {
    private mysqli $db;

    public function __construct(mysqli $db)
    {
        $this->db = $db;
    }

    public function createUser(
        string $nome,
        string $cognome,
        string $email_universitaria,
        string $password,
        string $ruolo,
        ?string $percorso_immagine_profilo = null
    ): int {
        $sql = "INSERT INTO utente (nome, cognome, email_universitaria, password, ruolo, saldo_conto, percorso_immagine_profilo)
                VALUES (?, ?, ?, ?, ?, ?, ?)";
        
        $saldo_conto = 0.0;
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param(
            'sssssds',
            $nome,
            $cognome,
            $email_universitaria,
            $password,
            $ruolo,
            $saldo_conto,
            $percorso_immagine_profilo
        );
        $stmt->execute();

        return (int) $this->db->insert_id;
    }

    public function getAllUsers(): array {
        $sql = "SELECT id_utente, nome, cognome, email_universitaria, ruolo, saldo_conto, percorso_immagine_profilo
                FROM utente
                ORDER BY cognome, nome";

        $result = $this->db->query($sql);
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    public function getUserById(int $id): ?array {
        $sql = "SELECT id_utente, nome, cognome, email_universitaria, ruolo, saldo_conto, percorso_immagine_profilo
                FROM utente
                WHERE id_utente = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('i', $id);
        $stmt->execute();

        $user = $stmt->get_result()->fetch_assoc();
        return $user ?: null;
    }

    public function getUserByEmail(string $email): ?array {
        $sql = "SELECT id_utente, nome, cognome, email_universitaria, password, ruolo, saldo_conto, percorso_immagine_profilo
                FROM utente
                WHERE email_universitaria = ?";

        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('s', $email);
        $stmt->execute();

        $user = $stmt->get_result()->fetch_assoc();
        return $user ?: null;
    }

}
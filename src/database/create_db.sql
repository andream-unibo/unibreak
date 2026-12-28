CREATE DATABASE IF NOT EXISTS bar_universitario
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE bar_universitario;

-- ==================== ENTITÀ PRINCIPALI ====================

CREATE TABLE utente (
    id_utente INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(50) NOT NULL,
    cognome VARCHAR(50) NOT NULL,
    email_universitaria VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    ruolo ENUM('studente', 'professore') NOT NULL,
    saldo_conto DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    percorso_immagine_profilo VARCHAR(255) DEFAULT NULL
);

CREATE TABLE gestore (
    id_gestore INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    credenziali VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE evento (
    codice VARCHAR(20) PRIMARY KEY,
    attivo BOOLEAN NOT NULL DEFAULT TRUE,
    data_creazione DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_utente INT NOT NULL,
    FOREIGN KEY (id_utente) REFERENCES utente(id_utente)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE ricarica (
    id_ricarica INT AUTO_INCREMENT PRIMARY KEY,
    importo DECIMAL(10, 2) NOT NULL,
    data_ora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_utente INT NOT NULL,
    FOREIGN KEY (id_utente) REFERENCES utente(id_utente)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE tessera (
    id_tessera INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descrizione TEXT,
    prezzo DECIMAL(10, 2) NOT NULL,
    numero_bollini INT NOT NULL,
    percorso_immagine VARCHAR(255) DEFAULT NULL
);

CREATE TABLE tessera_acquistata (
    id_tessera_acquistata INT AUTO_INCREMENT PRIMARY KEY,
    bollini_residui INT NOT NULL,
    data_acquisto DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_utente INT NOT NULL,
    id_tessera INT NOT NULL,
    FOREIGN KEY (id_utente) REFERENCES utente(id_utente)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (id_tessera) REFERENCES tessera(id_tessera)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE ordine (
    id_ordine INT AUTO_INCREMENT PRIMARY KEY,
    data_ora_ordine DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ora_ritiro TIME NOT NULL,
    nome_ritiro VARCHAR(100) NOT NULL,
    num_tavolo INT DEFAULT NULL,
    da_asporto BOOLEAN NOT NULL DEFAULT FALSE,
    metodo_pagamento VARCHAR(50) NOT NULL,
    stato ENUM('in preparazione', 'pronto', 'consegnato') NOT NULL DEFAULT 'in preparazione',
    tipo ENUM('app', 'da_tessera') NOT NULL,
    prezzo_totale DECIMAL(10, 2) DEFAULT NULL,
    id_utente INT DEFAULT NULL,
    codice_evento VARCHAR(20) DEFAULT NULL,
    id_tessera_acquistata INT DEFAULT NULL,
    id_gestore_pronto INT DEFAULT NULL,
    id_gestore_consegnato INT DEFAULT NULL,
    FOREIGN KEY (id_utente) REFERENCES utente(id_utente)
        ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (codice_evento) REFERENCES evento(codice)
        ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (id_tessera_acquistata) REFERENCES tessera_acquistata(id_tessera_acquistata)
        ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (id_gestore_pronto) REFERENCES gestore(id_gestore)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (id_gestore_consegnato) REFERENCES gestore(id_gestore)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE prodotto (
    id_prodotto INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    prezzo_base DECIMAL(8, 2) NOT NULL,
    quantita_disponibile INT NOT NULL DEFAULT 0,
    novita_fino_a DATE DEFAULT NULL,
    percorso_immagine VARCHAR(255) DEFAULT NULL,
    id_gestore INT NOT NULL,
    FOREIGN KEY (id_gestore) REFERENCES gestore(id_gestore)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE refill (
    id_refill INT AUTO_INCREMENT PRIMARY KEY,
    quantita INT NOT NULL,
    data_ora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_gestore INT NOT NULL,
    id_prodotto INT NOT NULL,
    FOREIGN KEY (id_gestore) REFERENCES gestore(id_gestore)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (id_prodotto) REFERENCES prodotto(id_prodotto)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE categoria (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE sconto (
    id_sconto INT AUTO_INCREMENT PRIMARY KEY,
    percentuale DECIMAL(5, 2) NOT NULL,
    data_inizio DATE NOT NULL,
    data_fine DATE NOT NULL,
    id_prodotto INT NOT NULL,
    id_gestore INT NOT NULL,
    FOREIGN KEY (id_prodotto) REFERENCES prodotto(id_prodotto)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (id_gestore) REFERENCES gestore(id_gestore)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE menu (
    id_menu INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    prezzo_menu DECIMAL(8, 2) NOT NULL
);

-- ==================== TABELLE PONTE (ASSOCIAZIONI N:M) ====================

CREATE TABLE ordine_prodotto (
    id_ordine INT NOT NULL,
    id_prodotto INT NOT NULL,
    qta INT NOT NULL DEFAULT 1,
    PRIMARY KEY (id_ordine, id_prodotto),
    FOREIGN KEY (id_ordine) REFERENCES ordine(id_ordine)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (id_prodotto) REFERENCES prodotto(id_prodotto)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE ordine_menu (
    id_ordine INT NOT NULL,
    id_menu INT NOT NULL,
    qta INT NOT NULL DEFAULT 1,
    PRIMARY KEY (id_ordine, id_menu),
    FOREIGN KEY (id_ordine) REFERENCES ordine(id_ordine)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (id_menu) REFERENCES menu(id_menu)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE menu_prodotto (
    id_menu INT NOT NULL,
    id_prodotto INT NOT NULL,
    PRIMARY KEY (id_menu, id_prodotto),
    FOREIGN KEY (id_menu) REFERENCES menu(id_menu)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (id_prodotto) REFERENCES prodotto(id_prodotto)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE prodotto_categoria (
    id_prodotto INT NOT NULL,
    id_categoria INT NOT NULL,
    PRIMARY KEY (id_prodotto, id_categoria),
    FOREIGN KEY (id_prodotto) REFERENCES prodotto(id_prodotto)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria)
        ON DELETE CASCADE ON UPDATE CASCADE
);
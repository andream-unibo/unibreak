USE bar_universitario;

-- 1. Utenti
INSERT INTO utente (nome, cognome, email_universitaria, password, ruolo, saldo_conto, percorso_immagine_profilo) VALUES
('Marco', 'Rossi', 'marco.rossi@studio.unibo.it', 'hashed_pw_1', 'studente', 25.50, '/img/profili/marco.jpg'),
('Giulia', 'Bianchi', 'giulia.bianchi@studio.unibo.it', 'hashed_pw_2', 'studente', 12.00, '/img/profili/giulia.jpg'),
('Luca', 'Verdi', 'luca.verdi@unibo.it', 'hashed_pw_3', 'professore', 50.00, NULL);

-- 2. Gestori
INSERT INTO gestore (nome, credenziali) VALUES
('Bar Centrale - Mario', 'admin_mario_hashed'),
('Bar Centrale - Anna', 'admin_anna_hashed');

-- 3. Eventi
INSERT INTO evento (codice, attivo, data_creazione, id_utente) VALUES
('LAUREA2026', TRUE, '2026-12-10 10:00:00', 1),
('SEMINARIO01', FALSE, '2026-11-05 14:30:00', 3);

-- 4. Ricariche
INSERT INTO ricarica (importo, data_ora, id_utente) VALUES
(20.00, '2026-12-18 09:15:00', 1),
(15.00, '2026-12-19 11:00:00', 2),
(50.00, '2026-12-15 08:45:00', 3);

-- 5. Categorie
INSERT INTO categoria (nome) VALUES
('Caffetteria'),
('Colazione'),
('Pranzo'),
('Bevande Fredde');

-- 6. Prodotti (ora con id_gestore che li ha aggiunti)
INSERT INTO prodotto (nome, prezzo_base, quantita_disponibile, novita_fino_a, percorso_immagine, id_gestore) VALUES
('Caffè Espresso', 1.10, 200, NULL, '/uploads/prodotti/caffe.jpg', 1),
('Cappuccino', 1.50, 150, NULL, '/uploads/prodotti/cappuccino.jpg', 1),
('Brioche al Pistacchio', 1.60, 40, CURDATE() + INTERVAL 30 DAY, '/uploads/prodotti/brioche_pistacchio.jpg', 1),
('Piadina Squacquerone e Rucola', 5.50, 30, NULL, '/uploads/prodotti/piadina.jpg', 2),
('Acqua Naturale 50cl', 1.00, 120, NULL, '/uploads/prodotti/acqua.jpg', 2);

-- 7. Associazione Prodotto - Categoria (N:M)
INSERT INTO prodotto_categoria (id_prodotto, id_categoria) VALUES
(1, 1), -- Caffè -> Caffetteria
(2, 1), -- Cappuccino -> Caffetteria
(2, 2), -- Cappuccino -> Colazione
(3, 2), -- Brioche -> Colazione
(4, 3), -- Piadina -> Pranzo
(5, 4); -- Acqua -> Bevande Fredde

-- 8. Sconti
INSERT INTO sconto (percentuale, data_inizio, data_fine, id_prodotto, id_gestore) VALUES
(20.00, '2026-12-01', '2026-12-31', 3, 1), -- 20% sulla Brioche al Pistacchio
(10.00, '2026-12-15', '2027-01-15', 4, 2); -- 10% sulla Piadina

-- 9. Menu
INSERT INTO menu (nome, prezzo_menu) VALUES
('Menu Colazione', 2.60),
('Menu Pranzo Rapido', 6.00);

-- 10. Associazione Menu - Prodotto (N:M)
INSERT INTO menu_prodotto (id_menu, id_prodotto) VALUES
(1, 2), -- Menu Colazione: Cappuccino
(1, 3), -- Menu Colazione: Brioche al Pistacchio
(2, 4), -- Menu Pranzo Rapido: Piadina
(2, 5); -- Menu Pranzo Rapido: Acqua

-- 11. Tessere (Catalogo)
INSERT INTO tessera (nome, descrizione, prezzo, numero_bollini, percorso_immagine) VALUES
('Tessera Caffè 10', 'Prepagata da 10 caffè espresso', 10.00, 10, '/img/tessere/tessera_caffe.png'),
('Tessera Colazioni 5', 'Prepagata per 5 colazioni complete (cappuccino + brioche)', 12.00, 5, '/img/tessere/tessera_colazione.png');

-- 12. Tessere Acquistate dagli utenti
INSERT INTO tessera_acquistata (bollini_residui, data_acquisto, id_utente, id_tessera) VALUES
(8, '2026-12-01 08:30:00', 1, 1),
(4, '2026-12-10 09:00:00', 2, 2);

-- 13. Ordini
INSERT INTO ordine (data_ora_ordine, ora_ritiro, nome_ritiro, num_tavolo, da_asporto, metodo_pagamento, stato, tipo, prezzo_totale, id_utente, codice_evento, id_tessera_acquistata, id_gestore_pronto, id_gestore_consegnato) VALUES
('2026-12-20 08:15:00', '08:25:00', 'Marco', NULL, TRUE, 'saldo_app', 'consegnato', 'app', 2.60, 1, NULL, NULL, 1, 2),
('2026-12-20 10:30:00', '10:35:00', 'Giulia', 4, FALSE, 'tessera', 'consegnato', 'da_tessera', 0.00, 2, NULL, 2, 2, 2),
('2026-12-20 12:45:00', '13:00:00', 'Invitato Laurea', NULL, FALSE, 'evento', 'in preparazione', 'app', 6.00, NULL, 'LAUREA2026', NULL, NULL, NULL);

-- 14. Associazione Ordine - Prodotto (N:M)
INSERT INTO ordine_prodotto (id_ordine, id_prodotto, qta) VALUES
(2, 2, 1), -- Giulia ordina 1 Cappuccino
(2, 3, 1); -- Giulia ordina 1 Brioche al Pistacchio

-- 15. Associazione Ordine - Menu (N:M)
INSERT INTO ordine_menu (id_ordine, id_menu, qta) VALUES
(1, 1, 1), -- Marco ordina 1 Menu Colazione
(3, 2, 1); -- Invitato Laurea ordina 1 Menu Pranzo Rapido

-- 16. Refill (storico ricariche scorte con quantità e data/ora)
INSERT INTO refill (quantita, data_ora, id_gestore, id_prodotto) VALUES
(100, '2026-12-26 07:30:00', 1, 1), -- Mario ricarica 100 Caffè Espresso
(20,  '2026-12-26 08:00:00', 1, 3), -- Mario ricarica 20 Brioche al Pistacchio
(15,  '2026-12-27 07:45:00', 2, 4), -- Anna ricarica 15 Piadine
(60,  '2026-12-27 08:10:00', 2, 5); -- Anna ricarica 60 Acqua Naturale 50cl
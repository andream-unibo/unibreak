<?php

class ProdottoRepository
{
    private $db;

    public function __construct($db)
    {
        $this->db = $db;
    }

    public function getAll()
    {
        $sql = "SELECT * FROM prodotto";
        $stmt = $this->db->query($sql);
        return $stmt->fetch_All(MYSQLI_ASSOC);
    }

    public function increment($idProdotto, $delta)
    {
        $sql = "UPDATE prodotto
                SET quantita_disponibile = quantita_disponibile + ?
                WHERE id_prodotto = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->bind_param('ii', $delta, $idProdotto);
        $stmt->execute();
        $aggiornato = $stmt->affected_rows > 0;
        $stmt->close();
        return $aggiornato;
    }

    // aggiungere prodotti, 
    // elimina, 
    // modifica la qunantità solo in positivo, 
    // applica sconti, 
    // toglie il flag novità d


}
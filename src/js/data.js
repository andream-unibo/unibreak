export async function richiestaAPI(path, options = {}) {
    const risposta = await fetch('/api/' + path, { cache: 'no-store', ...options });
    if (risposta.status === 204) return null;
    const dati = await risposta.json();
    if (!risposta.ok) {
        const errore = new Error(dati.errore || 'Errore HTTP: ' + risposta.status);
        errore.status = risposta.status;
        throw errore;
    }
    return dati;
}

export function jsonOptions(method, dati) {
    return {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dati)
    };
}

export function adattaProdottiCompleti(righe) {
    return righe.map(r => ({
        id: Number(r.id_prodotto),
        nome: r.nome,
        prezzo: Number(r.prezzo_base),
        quantita: Number(r.quantita_disponibile),
        nuovaQuantita: 0,
        categorie: r.categorie ? r.categorie.split(',').map(c => c.trim()) : [],
        percentuale: r.percentuale !== null && r.percentuale !== undefined ? Number(r.percentuale) : null,
        dataInizio: r.data_inizio || null,
        dataFine: r.data_fine || null,
        immagine: r.percorso_immagine || null
    }));
}

export async function caricaProdottiCompleti() {
    const dati = await richiestaAPI('prodottiCompleti');
    return adattaProdottiCompleti(dati);
}

export async function aggiornaQuantitaProdotto(id, quantita) {
    const dati = await richiestaAPI(
        `prodotti/${id}/quantita/${quantita}`,
        {method: 'PATCH'}
    );
    modifiche.value++; // segnala che il DB è stato aggiornato
    return dati;
}

export async function caricaCategorie() {
    const dati = await richiestaAPI('categorie');
    return dati.map(c => ({
        id: Number(c.id_categoria),
        nome: c.nome
    }));
}

export async function creaProdotto(prodotto) {
    const formData = new FormData();
    formData.append('nome', prodotto.nome);
    formData.append('prezzo_base', prodotto.prezzo_base);
    formData.append('quantita_disponibile', prodotto.quantita_disponibile);

    if (prodotto.immagine) {
        formData.append('immagine', prodotto.immagine);
    }

    // Per le categorie (array di ID)
    prodotto.categorie.forEach(idCat => {
        formData.append('categorie[]', idCat);
    });

    const response = await fetch('/api/prodotti', { // usa il tuo URL reale
        method: 'POST',
        body: formData
        // NON mettere headers: { 'Content-Type': 'multipart/form-data' }
    });

    const dati = await response.json();
    if (!response.ok) {
        throw new Error(dati.errore || 'Errore durante la creazione del prodotto');
    }

    modifiche.value++;
    return dati;
}

export async function creaSconto(sconto) {
    const dati = await richiestaAPI('prodotti/sconti', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sconto)
    });
    modifiche.value++;
    return dati;
}

export async function caricaTessere() {
    return await richiestaAPI('tessere');
}

export async function caricaMieTessere() {
    return await richiestaAPI('tessere/possedute');
}

export async function acquistaTessera(idTessera) {
    return await richiestaAPI(`tessere/${idTessera}/acquista`, { method: 'POST' });
}

export async function usaBollino(idTesseraAcquistata) {
    return await richiestaAPI(`tessere/${idTesseraAcquistata}/usa`, { method: 'POST' });
}

export async function creaEvento() {
    return await richiestaAPI('eventi', { method: 'POST' });
}

export async function caricaMieiEventi() {
    return await richiestaAPI('eventi');
}



export async function caricaOrdiniInPreparazione() {
    return await richiestaAPI('ordini/in-preparazione');
}

export async function caricaOrdiniDaConsegnare() {
    return await richiestaAPI('ordini/da-consegnare');
}

export async function segnaOrdinePronto(idOrdine) {
    const dati = await richiestaAPI(`ordini/${idOrdine}/pronto`, { method: 'PATCH' });
    modifiche.value++;
    return dati;
}

export async function segnaOrdineConsegnato(idOrdine) {
    const dati = await richiestaAPI(`ordini/${idOrdine}/consegnato`, { method: 'PATCH' });
    modifiche.value++;
    return dati;
}

export const modifiche = Vue.ref(0);
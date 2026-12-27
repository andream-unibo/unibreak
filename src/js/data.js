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
        dataFine: r.data_fine || null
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

    if (prodotto.novita) {
        formData.append('novita', prodotto.novita);
    }

    // Il tuo PHP accetta sia una stringa separata da virgole sia categorie[]
    formData.append('categorie', prodotto.categorie.join(','));

    if (prodotto.immagine) {
        formData.append('immagine', prodotto.immagine);
    }

    const dati = await richiestaAPI('prodotti', {
        method: 'POST',
        body: formData
    });
    modifiche.value++;
    return dati;
}

export const modifiche = Vue.ref(0);
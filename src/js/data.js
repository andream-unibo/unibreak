export async function richiestaAPI(path, options = {}) {
    const risposta = await fetch('./api/' + path, { cache: 'no-store', ...options });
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
    return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dati) };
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

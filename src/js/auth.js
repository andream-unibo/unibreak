import { richiestaAPI, jsonOptions } from './data.js';

export const auth = Vue.reactive({ utente: null });

export async function ripristinaSessione() {
    try {
        auth.utente = await richiestaAPI('me');
    } catch {
        auth.utente = null;
    }
}

export async function login(email_universitaria, password) {
    const res = await richiestaAPI('login', jsonOptions('POST', { email_universitaria, password }));
    auth.utente = res.user;
}

export async function register(datiUtente) {
    return await richiestaAPI('utenti', jsonOptions('POST', datiUtente));
}

export async function logout() {
    await richiestaAPI('logout', { method: 'POST' });
    auth.utente = null;
}

import { apiRequest, jsonOptions } from './data.js';

export const auth = Vue.reactive({
    user: null,
    eventCode: sessionStorage.getItem('codice_evento') || ''
});

export function setEventCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    auth.eventCode = clean;
    if (clean) {
        sessionStorage.setItem('codice_evento', clean);
    } else {
        sessionStorage.removeItem('codice_evento');
    }
}

export function clearEventCode() {
    setEventCode('');
}

export async function restoreSession() {
    try {
        auth.user = await apiRequest('me');
    } catch {
        auth.user = null;
    }
}

export async function login(university_email, password) {
    const res = await apiRequest('login', jsonOptions('POST', { university_email, password }));
    auth.user = res.user;
}

export async function managerLogin(name, password) {
    const res = await apiRequest('manager/login', jsonOptions('POST', { name, password }));
    auth.user = res.user;
}

export async function register(userData) {
    return await apiRequest('users', jsonOptions('POST', userData));
}

export async function logout() {
    await apiRequest('logout', { method: 'POST' });
    auth.user = null;
}
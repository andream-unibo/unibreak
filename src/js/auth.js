import { apiRequest, jsonOptions } from './data.js';

export const auth = Vue.reactive({ user: null });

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

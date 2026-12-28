import { auth } from '../auth.js';
import { UserCards } from '../components/UserCards.js';

export const Profile = {
    components: { UserCards },
    data() {
        return { auth };
    },
    template: /*html*/ `
        <section v-if="auth.utente">
            <h2>Profilo</h2>
            <p><strong>Nome:</strong> {{ auth.utente.nome }} {{ auth.utente.cognome }}</p>
            <p><strong>Email:</strong> {{ auth.utente.email_universitaria }}</p>
            <p><strong>Ruolo:</strong> {{ auth.utente.ruolo }}</p>
            <p><strong>Saldo conto:</strong> € {{ Number(auth.utente.saldo_conto).toFixed(2) }}</p>

            <hr />
            <user-cards></user-cards>
        </section>
    `
};

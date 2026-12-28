import { auth } from '../auth.js';
import { UserCards } from '../components/UserCards.js';

export const Profile = {
    components: { UserCards },
    data() {
        return { auth };
    },
    template: /*html*/ `
        <section v-if="auth.user">
            <h2>Profilo</h2>
            <p><strong>Nome:</strong> {{ auth.user.first_name }} {{ auth.user.last_name }}</p>
            <p><strong>Email:</strong> {{ auth.user.university_email }}</p>
            <p><strong>Ruolo:</strong> {{ auth.user.role }}</p>
            <p><strong>Saldo conto:</strong> € {{ Number(auth.user.account_balance).toFixed(2) }}</p>

            <hr />
            <user-cards></user-cards>
        </section>
    `
};

import { auth } from '../auth.js';

export const Home = {
    data() {
        return { auth };
    },
    template: /*html*/ `
        <section>
            <h2>Benvenuto su Unibreak</h2>
            <p v-if="!auth.utente">
                Accedi con la tua email universitaria per gestire tessere ed eventi.
            </p>
            <p v-if="!auth.utente">
                <router-link to="/login"><button type="button">Vai al Login</button></router-link>
            </p>
            <p v-else>
                Ciao <strong>{{ auth.utente.nome }} {{ auth.utente.cognome }}</strong> ({{ auth.utente.ruolo }})!
            </p>
        </section>
    `
};

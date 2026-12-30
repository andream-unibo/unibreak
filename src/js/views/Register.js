import { register, login } from '../auth.js';
import CardFields from '../components/CardFields.js';

export const Register = {
    components: { CardFields },

    data() {
        return {
            nome: '',
            cognome: '',
            university_email: '',
            password: '',
            role: 'student',
            card_number: '',
            card_expiry: '',
            card_cvv: '',
            submitting: false,
            error: ''
        };
    },

    methods: {
        async submit() {
            this.error = '';

            const cleanCard = this.card_number.replace(/\D/g, '');
            const cvvDigits = this.card_cvv.replace(/\D/g, '');

            if (cleanCard.length < 16) {
                this.error = 'Inserisci un numero di carta valido (16 cifre).';
                return;
            }
            if (!/^\d{2}\/\d{2}$/.test(this.card_expiry)) {
                this.error = 'Inserisci la scadenza nel formato MM/AA.';
                return;
            }
            if (cvvDigits.length < 3) {
                this.error = 'Inserisci un codice CVV valido (3 cifre).';
                return;
            }

            this.submitting = true;
            try {
                const last4 = cleanCard.slice(-4);
                await register({
                    first_name: this.nome,
                    last_name: this.cognome,
                    university_email: this.university_email,
                    password: this.password,
                    role: this.role,
                    card_last4: last4
                });
                const user = await login(this.university_email, this.password);
                if (user?.user_id) {
                    localStorage.setItem(`saved_card_${user.user_id}`, last4);
                }

                const redirect = sessionStorage.getItem('redirectAfterLogin') || '/';
                sessionStorage.removeItem('redirectAfterLogin');
                await this.$router.push(redirect);
            } catch (e) {
                this.error = e.message || 'Errore durante la registrazione.';
            } finally {
                this.submitting = false;
            }
        }
    },

    template: /*html*/`
        <section class="space-y-5">
            <header class="space-y-1">
                <router-link
                    to="/login"
                    class="inline-block text-xs font-semibold text-primary hover:underline"
                >
                    ← Torna al login
                </router-link>
                <h1 class="text-2xl font-bold text-ink">Registrati</h1>
                <p class="text-sm text-muted">
                    Crea il tuo account universitario per salvare scontrini, tessere e ordini.
                </p>
            </header>

            <form @submit.prevent="submit" class="space-y-5">
                <div class="rounded-2xl border border-border bg-white p-4 space-y-4">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label for="reg-nome" class="block text-xs font-semibold text-ink mb-1">
                                Nome
                            </label>
                            <input
                                id="reg-nome"
                                type="text"
                                v-model.trim="nome"
                                required
                                placeholder="Es. Mario"
                                class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </div>

                        <div>
                            <label for="reg-cognome" class="block text-xs font-semibold text-ink mb-1">
                                Cognome
                            </label>
                            <input
                                id="reg-cognome"
                                type="text"
                                v-model.trim="cognome"
                                required
                                placeholder="Es. Rossi"
                                class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </div>
                    </div>

                    <div>
                        <label for="reg-email" class="block text-xs font-semibold text-ink mb-1">
                            Email universitaria
                        </label>
                        <input
                            id="reg-email"
                            type="email"
                            v-model.trim="university_email"
                            required
                            placeholder="nome.cognome@studio.unibo.it"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>

                    <div>
                        <label for="reg-password" class="block text-xs font-semibold text-ink mb-1">
                            Password
                        </label>
                        <input
                            id="reg-password"
                            type="password"
                            v-model="password"
                            required
                            placeholder="••••••••"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>

                    <fieldset class="space-y-1.5">
                        <legend class="text-xs font-semibold text-ink">Ruolo</legend>
                        <div class="grid grid-cols-2 gap-2.5">
                            <button
                                type="button"
                                @click="role = 'student'"
                                :aria-pressed="role === 'student'"
                                :class="[
                                    'py-2 px-3.5 rounded-xl text-sm border transition',
                                    role === 'student'
                                        ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                        : 'bg-white text-muted border-border hover:bg-surface'
                                ]"
                            >
                                Studente
                            </button>
                            <button
                                type="button"
                                @click="role = 'professor'"
                                :aria-pressed="role === 'professor'"
                                :class="[
                                    'py-2 px-3.5 rounded-xl text-sm border transition',
                                    role === 'professor'
                                        ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                        : 'bg-white text-muted border-border hover:bg-surface'
                                ]"
                            >
                                Professore
                            </button>
                        </div>
                    </fieldset>

                    <!-- Carta di pagamento per ricariche e ordini -->
                    <div class="pt-3 border-t border-border space-y-3">
                        <p class="text-xs font-semibold text-ink">Carta di pagamento</p>
                        <CardFields
                            required
                            v-model:number="card_number"
                            v-model:expiry="card_expiry"
                            v-model:cvv="card_cvv"
                        />
                    </div>
                </div>

                <p v-if="error" role="alert" class="text-sm font-semibold text-danger">{{ error }}</p>

                <button
                    type="submit"
                    :disabled="submitting"
                    class="w-full py-3 px-4 rounded-xl bg-primary hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold transition"
                >
                    {{ submitting ? 'Registrazione in corso...' : 'Registrati' }}
                </button>
            </form>

            <p class="text-sm text-center text-muted">
                Hai già un account?
                <router-link to="/login" class="font-semibold text-primary hover:underline">
                    Accedi
                </router-link>
            </p>
        </section>
    `
};
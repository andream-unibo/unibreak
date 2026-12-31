import { auth, logout } from '../auth.js';
import { formatPrice } from '../utils.js';
import { UserCards } from '../components/UserCards.js';

export const Profile = {
    components: { UserCards },

    data() {
        return {
            auth,
            theme: localStorage.getItem('theme') || 'light',
            showRecharge: false,
            rechargeAmount: 10,
            quickAmounts: [5, 10, 20, 50],
            submitting: false,
            rechargeMessage: '',
            rechargeError: '',
            uploadingPhoto: false,
            photoMessage: '',
            photoError: '',
            logoutError: ''
        };
    },

    computed: {
        initials() {
            const first = this.auth.user?.first_name?.[0] || '';
            const last = this.auth.user?.last_name?.[0] || '';
            return (first + last).toUpperCase() || 'U';
        },

        roleLabel() {
            const map = {
                student: 'Studente',
                professor: 'Professore',
                manager: 'Gestore'
            };
            return map[this.auth.user?.role] || this.auth.user?.role || '';
        },

        savedCardLabel() {
            const last4 =
                this.auth.user?.card_last4 ||
                localStorage.getItem(`saved_card_${this.auth.user?.user_id}`);
            return last4 ? `Carta salvata •••• ${last4}` : 'Carta registrata sul profilo';
        }
    },

    methods: {
        formatPrice,

        setTheme(mode) {
            this.theme = mode;
            localStorage.setItem('theme', mode);
            document.documentElement.classList.toggle('dark', mode === 'dark');
            document.documentElement.dataset.theme = mode;
        },

        openPhotoPicker() {
            this.photoError = '';
            this.photoMessage = '';
            this.$refs.photoInput?.click();
        },

        async onPhotoSelected(event) {
            const file = event.target.files?.[0];
            if (!file) return;

            this.photoError = '';
            this.photoMessage = '';

            if (file.size > 2 * 1024 * 1024) {
                this.photoError = 'L\'immagine deve essere inferiore a 2 MB.';
                event.target.value = '';
                return;
            }

            this.uploadingPhoto = true;
            try {
                const formData = new FormData();
                formData.append('image', file);

                const res = await fetch('/api/me/profile-image', {
                    method: 'POST',
                    body: formData
                });
                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Errore nel caricamento della foto.');
                }

                this.auth.user.profile_image_path = data.profile_image_path;
                this.photoMessage = 'Foto profilo aggiornata.';
            } catch (e) {
                this.photoError = e.message || 'Errore nel caricamento della foto.';
            } finally {
                this.uploadingPhoto = false;
                event.target.value = '';
            }
        },

        toggleRecharge() {
            this.showRecharge = !this.showRecharge;
            this.rechargeError = '';
            this.rechargeMessage = '';
        },

        async confirmRecharge() {
            this.rechargeError = '';
            this.rechargeMessage = '';

            const amount = Number(this.rechargeAmount);
            if (!amount || amount <= 0) {
                this.rechargeError = 'Inserisci un importo valido maggiore di 0.';
                return;
            }

            this.submitting = true;
            try {
                const res = await fetch('/api/me/recharge', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount })
                });
                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Errore durante la ricarica.');
                }

                this.auth.user.account_balance = Number(data.account_balance);
                this.rechargeMessage = `Ricarica di ${this.formatPrice(amount)} completata.`;
                this.showRecharge = false;
            } catch (e) {
                this.rechargeError = e.message || 'Errore durante la ricarica.';
            } finally {
                this.submitting = false;
            }
        },

        async handleLogout() {
            this.logoutError = '';
            try {
                await logout();
                await this.$router.push('/');
            } catch (e) {
                this.logoutError = e.message || 'Errore durante il logout.';
            }
        }
    },

    template: /*html*/ `
        <section v-if="auth.user" class="space-y-6">
            <header>
                <h1 class="text-2xl font-bold text-ink">Profilo</h1>
                <p class="text-sm text-muted">Gestisci i tuoi dati, il saldo del conto e le tue tessere.</p>
            </header>

            <!-- Card Dati Utente + Foto Profilo -->
            <div class="rounded-2xl border border-border bg-white p-5 space-y-3">
                <div class="flex items-center gap-4">
                    <img
                        v-if="auth.user.profile_image_path"
                        :src="auth.user.profile_image_path"
                        :alt="auth.user.first_name"
                        class="w-14 h-14 rounded-full object-cover border border-border shrink-0"
                    />
                    <div
                        v-else
                        class="w-14 h-14 rounded-full bg-[#f2ecf8] text-primary font-bold text-base flex items-center justify-center shrink-0"
                        aria-hidden="true"
                    >
                        {{ initials }}
                    </div>

                    <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-2">
                            <h2 class="text-base font-bold text-ink truncate">
                                {{ auth.user.first_name }} {{ auth.user.last_name }}
                            </h2>
                            <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#f2ecf8] text-primary">
                                {{ roleLabel }}
                            </span>
                        </div>
                        <p class="text-sm text-muted truncate mt-0.5">
                            {{ auth.user.university_email }}
                        </p>
                    </div>

                    <input
                        ref="photoInput"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        class="hidden"
                        @change="onPhotoSelected"
                    />
                    <button
                        type="button"
                        @click="openPhotoPicker"
                        :disabled="uploadingPhoto"
                        class="px-3 py-1.5 rounded-xl border border-border bg-surface text-xs font-semibold text-primary hover:underline disabled:opacity-50 shrink-0"
                    >
                        {{ uploadingPhoto ? 'Caricamento...' : (auth.user.profile_image_path ? 'Cambia foto' : 'Aggiungi foto') }}
                    </button>
                </div>

                <p
                    v-if="photoMessage"
                    class="text-xs font-semibold text-[#2e7d5b] bg-[#e6f4ee] px-3 py-2 rounded-lg"
                >
                    {{ photoMessage }}
                </p>
                <p v-if="photoError" role="alert" class="text-xs font-semibold text-danger">
                    {{ photoError }}
                </p>
            </div>

            <!-- Riquadro CONTO attuale e Ricarica -->
            <div class="rounded-2xl border border-border bg-white p-5 space-y-4">
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <p class="text-xs font-semibold uppercase tracking-wider text-muted">
                            Conto attuale
                        </p>
                        <p class="text-3xl font-extrabold text-primary mt-1 leading-none">
                            {{ formatPrice(Number(auth.user.account_balance || 0)) }}
                        </p>
                        <p class="text-xs text-muted mt-2">
                            {{ savedCardLabel }}
                        </p>
                    </div>

                    <button
                        type="button"
                        @click="toggleRecharge"
                        class="px-4 py-2 rounded-xl bg-primary hover:bg-[#462d61] text-white text-sm font-semibold transition shrink-0"
                    >
                        {{ showRecharge ? 'Chiudi' : 'Ricarica' }}
                    </button>
                </div>

                <p
                    v-if="rechargeMessage"
                    class="text-xs font-semibold text-[#2e7d5b] bg-[#e6f4ee] px-3 py-2 rounded-lg"
                >
                    {{ rechargeMessage }}
                </p>

                <form
                    v-if="showRecharge"
                    @submit.prevent="confirmRecharge"
                    class="pt-4 border-t border-border space-y-3"
                >
                    <p class="text-xs font-semibold text-ink">Scegli l'importo da ricaricare</p>

                    <div class="grid grid-cols-4 gap-2">
                        <button
                            v-for="val in quickAmounts"
                            :key="val"
                            type="button"
                            @click="rechargeAmount = val"
                            :class="[
                                'py-2 rounded-xl text-sm border transition',
                                Number(rechargeAmount) === val
                                    ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                    : 'bg-white text-muted border-border hover:bg-surface'
                            ]"
                        >
                            +{{ val }}€
                        </button>
                    </div>

                    <p v-if="rechargeError" role="alert" class="text-xs font-semibold text-danger">
                        {{ rechargeError }}
                    </p>

                    <button
                        type="submit"
                        :disabled="submitting"
                        class="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold transition"
                    >
                        {{ submitting ? 'Ricarica in corso...' : 'Conferma ricarica di ' + formatPrice(Number(rechargeAmount || 0)) }}
                    </button>
                </form>
            </div>

            <!-- Riquadro Aspetto (Tema Chiaro / Scuro) -->
            <div class="rounded-2xl border border-border bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <p class="text-sm font-bold text-ink">Tema dell'app</p>
                    <p class="text-xs text-muted mt-0.5">
                        Scegli tra modalità chiara e scura.
                    </p>
                </div>

                <div class="inline-flex rounded-xl border border-border bg-surface p-1 gap-1 self-start sm:self-auto">
                    <button
                        type="button"
                        @click="setTheme('light')"
                        :aria-pressed="theme === 'light'"
                        :class="[
                            'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition',
                            theme === 'light'
                                ? 'bg-primary text-white'
                                : 'text-muted hover:text-ink'
                        ]"
                    >
                        Chiaro
                    </button>
                    <button
                        type="button"
                        @click="setTheme('dark')"
                        :aria-pressed="theme === 'dark'"
                        :class="[
                            'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition',
                            theme === 'dark'
                                ? 'bg-primary text-white'
                                : 'text-muted hover:text-ink'
                        ]"
                    >
                        Scuro
                    </button>
                </div>
            </div>

            <!-- Sezione Acquisto Tessere -->
            <div class="pt-2">
                <user-cards></user-cards>
            </div>

            <!-- Sezione Esci -->
            <div class="pt-2 border-t border-border space-y-2">
                <p v-if="logoutError" role="alert" class="text-xs font-semibold text-danger">{{ logoutError }}</p>
                <button
                    type="button"
                    @click="handleLogout"
                    class="w-full py-2.5 px-4 rounded-xl border border-primary text-primary hover:bg-primary hover:text-white text-sm font-semibold transition"
                >
                    Esci dall'account
                </button>
            </div>
        </section>
    `
};
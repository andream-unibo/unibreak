import { cart } from '../cart.js';
import { auth } from '../auth.js';
import CardPaymentForm from '../components/CardPaymentForm.js';
import OrderReceipt from '../components/OrderReceipt.js';
import OrderSummaryBox from '../components/OrderSummaryBox.js';
import { formatPrice } from '../utils.js';

const ORARIO_APERTURA = '08:00';
const ORARIO_CHIUSURA = '19:00';

export default {
    components: {
        CardPaymentForm,
        OrderReceipt,
        OrderSummaryBox
    },

    data() {
        return {
            cart,
            auth,
            ritiro: 'bancone',
            consumazione: 'asporto',
            numTavolo: '',
            quando: 'subito',
            oraProgrammata: '',
            metodoPagamento: 'carta',
            pickupName: '',
            showCardStep: false,
            submitting: false,
            error: null,
            confirmedOrder: null
        };
    },

    mounted() {
        const saved = sessionStorage.getItem('pendingOrder');
        if (saved) {
            try {
                const draft = JSON.parse(saved);
                this.ritiro = draft.ritiro ?? this.ritiro;
                this.consumazione = draft.consumazione ?? this.consumazione;
                this.numTavolo = draft.numTavolo ?? this.numTavolo;
                this.quando = draft.quando ?? this.quando;
                this.oraProgrammata = draft.oraProgrammata ?? this.oraProgrammata;
                this.metodoPagamento = draft.metodoPagamento ?? this.metodoPagamento;
                this.pickupName = draft.pickupName ?? this.pickupName;
            } catch {
                // ignore invalid draft
            }
            sessionStorage.removeItem('pendingOrder');
        }
    },

    computed: {
        isEmpty() {
            return this.cart.getTotalItems() === 0;
        },

        isEventMode() {
            return Boolean(this.auth.eventCode);
        },

        availableSlots() {
            const toMinutes = (hhmm) => {
                const [h, m] = hhmm.split(':').map(Number);
                return h * 60 + m;
            };

            const start = toMinutes(ORARIO_APERTURA) + 15;
            const end = toMinutes(ORARIO_CHIUSURA) - 15;
            const slots = [];

            for (let mins = start; mins <= end; mins += 15) {
                const hh = String(Math.floor(mins / 60)).padStart(2, '0');
                const mm = String(mins % 60).padStart(2, '0');
                slots.push(`${hh}:${mm}`);
            }

            return slots;
        }
    },

    methods: {
        savePendingOrderAndGo(path) {
            sessionStorage.setItem('pendingOrder', JSON.stringify({
                ritiro: this.ritiro,
                consumazione: this.consumazione,
                numTavolo: this.numTavolo,
                quando: this.quando,
                oraProgrammata: this.oraProgrammata,
                metodoPagamento: this.metodoPagamento,
                pickupName: this.pickupName
            }));
            sessionStorage.setItem('redirectAfterLogin', '/orders');
            this.$router.push(path);
        },
        formatPrice,

        getCurrentPickupTime() {
            const now = new Date(Date.now() + 10 * 60 * 1000);
            const hh = String(now.getHours()).padStart(2, '0');
            const mm = String(now.getMinutes()).padStart(2, '0');
            return `${hh}:${mm}`;
        },

        handleSummarySubmit() {
            this.error = null;

            if (this.isEmpty) {
                this.error = 'Il carrello è vuoto.';
                return;
            }

            if (this.ritiro === 'tavolo' && !String(this.numTavolo).trim()) {
                this.error = 'Inserisci il numero del tavolo.';
                return;
            }

            if (!this.isEventMode && this.ritiro === 'bancone' && this.quando === 'programma' && !this.oraProgrammata) {
                this.error = 'Seleziona uno slot orario di ritiro.';
                return;
            }

            if (!this.auth.user && !this.pickupName.trim()) {
                this.error = 'Inserisci un nome per il ritiro.';
                return;
            }

            if (!this.isEventMode && !this.auth.user && this.metodoPagamento === 'carta') {
                this.showCardStep = true;
                return;
            }

            this.sendOrderToServer();
        },

        async sendOrderToServer(cardHolder = '') {
            this.error = null;

            const oraRitiro = (this.isEventMode || this.ritiro === 'tavolo' || this.quando === 'subito')
                ? this.getCurrentPickupTime()
                : this.oraProgrammata;

            const isAsporto = !this.isEventMode && this.ritiro === 'bancone' && this.consumazione === 'asporto';
            const total = Number(this.cart.getTotalPrice().toFixed(2));
            const paymentMethod = this.isEventMode ? 'evento' : this.metodoPagamento;

            const receiptItems = [
                ...this.cart.products.map(p => ({ name: p.name, qty: p.qty, subtotale: p.price * p.qty })),
                ...this.cart.menus.map(m => ({ name: m.name, qty: m.qty, subtotale: m.price * m.qty }))
            ];

            const payload = {
                pickup_name: this.auth.user?.first_name || this.pickupName.trim() || cardHolder || 'Ospite',
                pickup_time: oraRitiro,
                takeaway: isAsporto,
                table_number: this.ritiro === 'tavolo' ? Number(this.numTavolo) : null,
                payment_method: paymentMethod,
                total_price: total,
                user_id: this.auth.user?.user_id ?? null,
                event_code: this.isEventMode ? this.auth.eventCode : null,
                products: this.cart.products.map(p => ({
                    product_id: p.product_id,
                    qty: p.qty
                })),
                menus: this.cart.menus.map(m => ({
                    menu_id: m.menu_id,
                    qty: m.qty
                }))
            };

            this.submitting = true;
            try {
                const res = await fetch('/api/orders', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Errore durante la creazione dell\'ordine');
                }

                if (data.account_balance !== undefined && this.auth.user) {
                    this.auth.user.account_balance = Number(data.account_balance);
                }

                this.confirmedOrder = {
                    id: data.order_id,
                    total,
                    items: receiptItems,
                    ritiro: this.ritiro,
                    daAsporto: isAsporto,
                    numTavolo: this.numTavolo,
                    metodoPagamento: paymentMethod,
                    eventCode: this.isEventMode ? this.auth.eventCode : null,
                    ora: oraRitiro
                };
                if (!this.auth.user) {
                    sessionStorage.setItem('lastGuestOrder', JSON.stringify(this.confirmedOrder));
                }
                this.showCardStep = false;
                this.cart.clear();
            } catch (err) {
                this.error = err.message || 'Errore di rete durante l\'invio dell\'ordine';
            } finally {
                this.submitting = false;
            }
        }
    },

    template: /*html*/ `
        <section>
            <!-- Stato 1: CONFERMA E SCONTRINO -->
            <OrderReceipt
                v-if="confirmedOrder"
                :order="confirmedOrder"
                :is-logged-in="Boolean(auth.user)"
            />

            <!-- Stato 2: CARRELLO VUOTO -->
            <div v-else-if="isEmpty" class="border border-border rounded-2xl p-6 text-center space-y-3">
                <p class="text-sm text-muted">Non hai ancora aggiunto nulla al carrello.</p>
                <router-link
                    to="/"
                    class="inline-block bg-primary hover:bg-[#462d61] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
                >
                    Torna al menù
                </router-link>
            </div>

            <!-- Stato 3: INSERIMENTO DATI CARTA (ospite) -->
            <CardPaymentForm
                v-else-if="showCardStep"
                :total="cart.getTotalPrice()"
                :submitting="submitting"
                :server-error="error"
                @back="showCardStep = false; error = null"
                @confirm="sendOrderToServer"
            />

            <!-- Stato 4: RIEPILOGO ORDINE -->
            <form v-else @submit.prevent="handleSummarySubmit" class="space-y-5">
                <header>
                    <h1 class="text-2xl font-bold text-ink">
                        <span v-if="isEventMode">Riepilogo ordine evento</span>
                        <span v-else>Riepilogo ordine</span>
                    </h1>
                    <p v-if="isEventMode" class="text-sm text-muted">
                        Questo scontrino verrà addebitato al creatore dell'evento.
                    </p>
                    <p v-else class="text-sm text-muted">
                        Controlla cosa hai scelto prima di pagare.
                    </p>
                </header>

                <OrderSummaryBox
                    :products="cart.products"
                    :menus="cart.menus"
                    :total="cart.getTotalPrice()"
                    :is-event-mode="isEventMode"
                />

                <!-- Modalità di ritiro -->
                <fieldset class="space-y-2">
                    <legend class="text-xs font-semibold text-ink">Modalità di ritiro</legend>
                    <div class="grid grid-cols-2 gap-2.5">
                        <button
                            type="button"
                            @click="ritiro = 'tavolo'; quando = 'subito'; oraProgrammata = ''"
                            :aria-pressed="ritiro === 'tavolo'"
                            :class="[
                                'py-2.5 px-3.5 rounded-xl text-sm text-left border transition',
                                ritiro === 'tavolo'
                                    ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                    : 'bg-white text-muted border-border hover:bg-surface'
                            ]"
                        >
                            Al tavolo
                        </button>
                        <button
                            type="button"
                            @click="ritiro = 'bancone'"
                            :aria-pressed="ritiro === 'bancone'"
                            :class="[
                                'py-2.5 px-3.5 rounded-xl text-sm text-left border transition',
                                ritiro === 'bancone'
                                    ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                    : 'bg-white text-muted border-border hover:bg-surface'
                            ]"
                        >
                            Al bancone
                        </button>
                    </div>

                    <div v-if="ritiro === 'tavolo'" class="pt-1 space-y-1">
                        <label for="num-tavolo" class="block text-xs font-semibold text-muted">
                            Numero del tavolo
                        </label>
                        <input
                            id="num-tavolo"
                            v-model="numTavolo"
                            type="number"
                            min="1"
                            placeholder="Es. 5"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>

                    <div v-else-if="!isEventMode" class="pt-1 space-y-1.5">
                        <span class="block text-xs font-semibold text-muted">Consumazione</span>
                        <div class="flex flex-wrap gap-2">
                            <button
                                type="button"
                                @click="consumazione = 'asporto'"
                                :aria-pressed="consumazione === 'asporto'"
                                :class="[
                                    'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                    consumazione === 'asporto'
                                        ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                        : 'bg-white text-muted border-border hover:bg-surface'
                                ]"
                            >
                                Da portare via
                            </button>
                            <button
                                type="button"
                                @click="consumazione = 'qui'"
                                :aria-pressed="consumazione === 'qui'"
                                :class="[
                                    'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                    consumazione === 'qui'
                                        ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                        : 'bg-white text-muted border-border hover:bg-surface'
                                ]"
                            >
                                Da mangiare qui
                            </button>
                        </div>
                    </div>
                </fieldset>

                <!-- Quando (solo per ordini normali al bancone) -->
                <fieldset v-if="!isEventMode && ritiro === 'bancone'" class="space-y-2">
                    <legend class="text-xs font-semibold text-ink">Quando</legend>
                    <div class="flex flex-wrap gap-2">
                        <button
                            type="button"
                            @click="quando = 'subito'"
                            :aria-pressed="quando === 'subito'"
                            :class="[
                                'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                quando === 'subito'
                                    ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                    : 'bg-white text-muted border-border hover:bg-surface'
                            ]"
                        >
                            Il prima possibile
                        </button>
                        <button
                            type="button"
                            @click="quando = 'programma'"
                            :aria-pressed="quando === 'programma'"
                            :class="[
                                'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                quando === 'programma'
                                    ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                    : 'bg-white text-muted border-border hover:bg-surface'
                            ]"
                        >
                            Programma
                        </button>
                    </div>

                    <div v-if="quando === 'programma'" class="pt-1">
                        <label for="ora-ritiro" class="block text-xs font-semibold text-muted mb-1">
                            Scegli uno slot (ogni 15 min)
                        </label>
                        <select
                            id="ora-ritiro"
                            v-model="oraProgrammata"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                            <option value="" disabled>Seleziona un orario...</option>
                            <option v-for="slot in availableSlots" :key="slot" :value="slot">
                                {{ slot }}
                            </option>
                        </select>
                    </div>
                </fieldset>

                <!-- Nome per il ritiro (utenti non registrati) -->
                <div v-if="!auth.user">
                    <label for="nome-ritiro" class="block text-xs font-semibold text-ink mb-1">
                        Nome per il ritiro
                    </label>
                    <input
                        id="nome-ritiro"
                        v-model="pickupName"
                        type="text"
                        placeholder="Es. Mario"
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <!-- Metodo di pagamento (solo per ordini normali) -->
                <fieldset v-if="!isEventMode" class="space-y-2">
                    <legend class="text-xs font-semibold text-ink">Metodo di pagamento</legend>
                    <div class="flex flex-wrap gap-2">
                        <button
                            type="button"
                            @click="metodoPagamento = 'carta'"
                            :aria-pressed="metodoPagamento === 'carta'"
                            :class="[
                                'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                metodoPagamento === 'carta'
                                    ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                    : 'bg-white text-muted border-border hover:bg-surface'
                            ]"
                        >
                            {{ auth.user ? 'Conto personale' : 'Carta' }}
                        </button>
                        <button
                            type="button"
                            @click="metodoPagamento = 'bancone'"
                            :aria-pressed="metodoPagamento === 'bancone'"
                            :class="[
                                'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                metodoPagamento === 'bancone'
                                    ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                    : 'bg-white text-muted border-border hover:bg-surface'
                            ]"
                        >
                            Paga al bancone
                        </button>
                    </div>
                </fieldset>

                <p v-if="error" role="alert" class="text-sm font-semibold text-danger">{{ error }}</p>

                <!-- Bottone principale -->
                <div class="space-y-2 pt-1">
                    <button
                        type="submit"
                        :disabled="submitting"
                        class="w-full bg-primary hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold py-3 rounded-xl transition"
                    >
                        <span v-if="submitting">Invio in corso...</span>
                        <span v-else-if="isEventMode">
                            Conferma ordine evento
                        </span>
                        <span v-else>
                            Paga {{ formatPrice(cart.getTotalPrice()) }}{{ auth.user ? '' : ' senza account' }}
                        </span>
                    </button>
                    <p v-if="!auth.user && !isEventMode" class="text-xs text-muted text-center">
                        Vuoi salvare l'ordine sul tuo account?
                        <a href="#/login" @click.prevent="savePendingOrderAndGo('/login')" class="text-primary font-semibold hover:underline">Accedi</a>
                        o
                        <a href="#/register" @click.prevent="savePendingOrderAndGo('/register')" class="text-primary font-semibold hover:underline">Registrati</a>
                        prima di confermare.
                    </p>
                </div>
            </form>
        </section>
    `
};
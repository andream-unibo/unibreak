import { cart } from '../cart.js';
import { auth } from '../auth.js';
import CardPaymentForm from '../components/CardPaymentForm.js';
import OrderReceipt from '../components/OrderReceipt.js';
import { formatPrice } from '../utils.js';

const ORARIO_APERTURA = '08:00';
const ORARIO_CHIUSURA = '19:00';

export default {
    components: {
        CardPaymentForm,
        OrderReceipt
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

    computed: {
        isEmpty() {
            return this.cart.getTotalItems() === 0;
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

            if (this.ritiro === 'bancone' && this.quando === 'programma' && !this.oraProgrammata) {
                this.error = 'Seleziona uno slot orario di ritiro.';
                return;
            }

            if (!this.auth.utente && !this.pickupName.trim()) {
                this.error = 'Inserisci un nome per il ritiro.';
                return;
            }

            if (!this.auth.utente && this.metodoPagamento === 'carta') {
                this.showCardStep = true;
                return;
            }

            this.sendOrderToServer();
        },

        async sendOrderToServer(cardHolder = '') {
            this.error = null;

            const oraRitiro = (this.ritiro === 'tavolo' || this.quando === 'subito')
                ? this.getCurrentPickupTime()
                : this.oraProgrammata;

            const isAsporto = this.ritiro === 'bancone' && this.consumazione === 'asporto';
            const total = Number(this.cart.getTotalPrice().toFixed(2));

            const receiptItems = [
                ...this.cart.products.map(p => ({ nome: p.nome, qta: p.qta, subtotale: p.price * p.qta })),
                ...this.cart.menus.map(m => ({ nome: m.nome, qta: m.qta, subtotale: m.price * m.qta }))
            ];

            const payload = {
                nome_ritiro: this.auth.utente?.nome || this.pickupName.trim() || cardHolder || 'Ospite',
                ora_ritiro: oraRitiro,
                da_asporto: isAsporto,
                num_tavolo: this.ritiro === 'tavolo' ? Number(this.numTavolo) : null,
                metodo_pagamento: this.metodoPagamento,
                prezzo_totale: total,
                id_utente: this.auth.utente?.id_utente ?? null,
                products: this.cart.products.map(p => ({
                    id_prodotto: p.id_prodotto,
                    qta: p.qta
                })),
                menus: this.cart.menus.map(m => ({
                    id_menu: m.id_menu,
                    qta: m.qta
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

                this.confirmedOrder = {
                    id: data.id_ordine,
                    total,
                    items: receiptItems,
                    ritiro: this.ritiro,
                    daAsporto: isAsporto,
                    numTavolo: this.numTavolo,
                    metodoPagamento: this.metodoPagamento,
                    ora: oraRitiro
                };
                this.showCardStep = false;
                this.cart.clear();
            } catch (err) {
                this.error = err.message || 'Errore di rete durante l\'invio dell\'ordine';
            } finally {
                this.submitting = false;
            }
        }
    },

    template:  /*html*/ `
        <section>
            <!-- Stato 1: CONFERMA E SCONTRINO -->
            <OrderReceipt
                v-if="confirmedOrder"
                :order="confirmedOrder"
                :is-logged-in="Boolean(auth.utente)"
            />

            <!-- Stato 2: CARRELLO VUOTO -->
            <div v-else-if="isEmpty" class="border border-[#e5e0ec] rounded-2xl p-6 text-center space-y-3">
                <p class="text-sm text-[#6e6878]">Non hai ancora aggiunto nulla al carrello.</p>
                <router-link
                    to="/menu"
                    class="inline-block bg-[#5b3e7a] hover:bg-[#462d61] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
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
                    <h1 class="text-2xl font-bold text-[#1c1921]">Riepilogo ordine</h1>
                    <p class="text-sm text-[#6e6878]">Controlla cosa hai scelto prima di pagare.</p>
                </header>

                <!-- Box Il tuo ordine -->
                <div class="border border-[#e5e0ec] rounded-2xl p-4 bg-white">
                    <h2 class="text-sm font-bold text-[#1c1921] mb-3">Il tuo ordine</h2>

                    <ul class="space-y-2 text-sm text-[#6e6878]">
                        <li v-for="p in cart.products" :key="'p-' + p.id_prodotto" class="flex justify-between">
                            <span>{{ p.qta }} × {{ p.nome }}</span>
                            <span class="font-semibold text-[#1c1921]">{{ formatPrice(p.price * p.qta) }}</span>
                        </li>
                        <li v-for="m in cart.menus" :key="'m-' + m.id_menu" class="flex justify-between">
                            <span>{{ m.qta }} × {{ m.nome }}</span>
                            <span class="font-semibold text-[#1c1921]">{{ formatPrice(m.price * m.qta) }}</span>
                        </li>
                    </ul>

                    <div class="flex justify-between items-center mt-3 pt-3 border-t border-[#e5e0ec] text-sm font-bold text-[#1c1921]">
                        <span>Totale da pagare</span>
                        <span>{{ formatPrice(cart.getTotalPrice()) }}</span>
                    </div>
                </div>

                <!-- Modalità di ritiro -->
                <fieldset class="space-y-2">
                    <legend class="text-xs font-semibold text-[#1c1921]">Modalità di ritiro</legend>
                    <div class="grid grid-cols-2 gap-2.5">
                        <button
                            type="button"
                            @click="ritiro = 'tavolo'; quando = 'subito'; oraProgrammata = ''"
                            :aria-pressed="ritiro === 'tavolo'"
                            :class="[
                                'py-2.5 px-3.5 rounded-xl text-sm text-left border transition',
                                ritiro === 'tavolo'
                                    ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                    : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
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
                                    ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                    : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
                            ]"
                        >
                            Al bancone
                        </button>
                    </div>

                    <div v-if="ritiro === 'tavolo'" class="pt-1 space-y-1">
                        <label for="num-tavolo" class="block text-xs font-semibold text-[#6e6878]">
                            Numero del tavolo
                        </label>
                        <input
                            id="num-tavolo"
                            v-model="numTavolo"
                            type="number"
                            min="1"
                            placeholder="Es. 5"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                        />
                    </div>

                    <div v-else class="pt-1 space-y-1.5">
                        <span class="block text-xs font-semibold text-[#6e6878]">Consumazione</span>
                        <div class="flex flex-wrap gap-2">
                            <button
                                type="button"
                                @click="consumazione = 'asporto'"
                                :aria-pressed="consumazione === 'asporto'"
                                :class="[
                                    'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                    consumazione === 'asporto'
                                        ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                        : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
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
                                        ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                        : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
                                ]"
                            >
                                Da mangiare qui
                            </button>
                        </div>
                    </div>
                </fieldset>

                <!-- Quando (solo per ritiro al bancone) -->
                <fieldset v-if="ritiro === 'bancone'" class="space-y-2">
                    <legend class="text-xs font-semibold text-[#1c1921]">Quando</legend>
                    <div class="flex flex-wrap gap-2">
                        <button
                            type="button"
                            @click="quando = 'subito'"
                            :aria-pressed="quando === 'subito'"
                            :class="[
                                'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                quando === 'subito'
                                    ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                    : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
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
                                    ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                    : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
                            ]"
                        >
                            Programma
                        </button>
                    </div>

                    <div v-if="quando === 'programma'" class="pt-1">
                        <label for="ora-ritiro" class="block text-xs font-semibold text-[#6e6878] mb-1">
                            Scegli uno slot (ogni 15 min)
                        </label>
                        <select
                            id="ora-ritiro"
                            v-model="oraProgrammata"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] bg-white focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                        >
                            <option value="" disabled>Seleziona un orario...</option>
                            <option v-for="slot in availableSlots" :key="slot" :value="slot">
                                {{ slot }}
                            </option>
                        </select>
                    </div>
                </fieldset>

                <!-- Nome per il ritiro (solo per utenti non registrati) -->
                <div v-if="!auth.utente">
                    <label for="nome-ritiro" class="block text-xs font-semibold text-[#1c1921] mb-1">
                        Nome per il ritiro
                    </label>
                    <input
                        id="nome-ritiro"
                        v-model="pickupName"
                        type="text"
                        placeholder="Es. Mario"
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                    />
                </div>

                <!-- Metodo di pagamento -->
                <fieldset class="space-y-2">
                    <legend class="text-xs font-semibold text-[#1c1921]">Metodo di pagamento</legend>
                    <div class="flex flex-wrap gap-2">
                        <button
                            type="button"
                            @click="metodoPagamento = 'carta'"
                            :aria-pressed="metodoPagamento === 'carta'"
                            :class="[
                                'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                metodoPagamento === 'carta'
                                    ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                    : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
                            ]"
                        >
                            Carta
                        </button>
                        <button
                            type="button"
                            @click="metodoPagamento = 'bancone'"
                            :aria-pressed="metodoPagamento === 'bancone'"
                            :class="[
                                'py-1.5 px-3.5 rounded-lg text-sm border transition',
                                metodoPagamento === 'bancone'
                                    ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                    : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
                            ]"
                        >
                            Paga al bancone
                        </button>
                    </div>
                </fieldset>

                <p v-if="error" role="alert" class="text-sm font-semibold text-[#b84a39]">{{ error }}</p>

                <!-- Bottone principale -->
                <div class="space-y-2 pt-1">
                    <button
                        type="submit"
                        :disabled="submitting"
                        class="w-full bg-[#5b3e7a] hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold py-3 rounded-xl transition"
                    >
                        <span v-if="submitting">Invio in corso...</span>
                        <span v-else>
                            Paga {{ formatPrice(cart.getTotalPrice()) }}{{ auth.utente ? '' : ' senza account' }}
                        </span>
                    </button>
                    <p v-if="!auth.utente" class="text-xs text-[#6e6878]">
                        Puoi creare un account dopo il pagamento per salvare lo scontrino.
                    </p>
                </div>
            </form>
        </section>
    `
};
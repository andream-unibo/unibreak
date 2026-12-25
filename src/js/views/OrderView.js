import { cart } from '../cart.js';
import { auth } from '../auth.js';

export default {
    data() {
        return {
            cart,
            auth,
            ritiro: 'bancone',       // 'tavolo' | 'bancone'
            numTavolo: '',
            quando: 'subito',        // 'subito' | 'programma'
            oraProgrammata: '',
            metodoPagamento: 'carta', // 'carta' | 'bancone'
            submitting: false,
            error: null,
            confirmedOrder: null,    // { id, total, items, ritiro, numTavolo, metodoPagamento, ora }
            showReceipt: false
        };
    },

    computed: {
        isEmpty() {
            return this.cart.getTotalItems() === 0;
        }
    },

    methods: {
        formatPrice(value) {
            return '€ ' + Number(value).toFixed(2).replace('.', ',');
        },

        getCurrentPickupTime() {
            const now = new Date(Date.now() + 10 * 60 * 1000);
            const hh = String(now.getHours()).padStart(2, '0');
            const mm = String(now.getMinutes()).padStart(2, '0');
            return `${hh}:${mm}`;
        },

        async submitOrder() {
            this.error = null;

            if (this.isEmpty) {
                this.error = 'Il carrello è vuoto.';
                return;
            }

            if (this.ritiro === 'tavolo' && !String(this.numTavolo).trim()) {
                this.error = 'Inserisci il numero del tavolo.';
                return;
            }

            if (this.quando === 'programma' && !this.oraProgrammata) {
                this.error = 'Seleziona un orario di ritiro.';
                return;
            }

            const oraRitiro = this.quando === 'subito'
                ? this.getCurrentPickupTime()
                : this.oraProgrammata;

            const total = Number(this.cart.getTotalPrice().toFixed(2));

            const receiptItems = [
                ...this.cart.products.map(p => ({ nome: p.nome, qta: p.qta, subtotale: p.price * p.qta })),
                ...this.cart.menus.map(m => ({ nome: m.nome, qta: m.qta, subtotale: m.price * m.qta }))
            ];

            const payload = {
                nome_ritiro: this.auth.utente?.nome || 'Ospite',
                ora_ritiro: oraRitiro,
                da_asporto: this.ritiro === 'bancone',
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
                    numTavolo: this.numTavolo,
                    metodoPagamento: this.metodoPagamento,
                    ora: oraRitiro
                };
                this.cart.clear();
            } catch (err) {
                this.error = err.message || 'Errore di rete durante l\'invio dell\'ordine';
            } finally {
                this.submitting = false;
            }
        }
    },

    template: `
        <section>
            <!-- Stato 1: DOPO IL PAGAMENTO / CONFERMA -->
            <div v-if="confirmedOrder" class="border border-[#e5e0ec] rounded-2xl p-5 bg-white space-y-4">
                <div class="space-y-1.5">
                    <h1 class="text-lg font-bold text-[#1c1921] flex items-center gap-2">
                        <span class="text-[#5b3e7a]" aria-hidden="true">✓</span>
                        Ordine confermato
                    </h1>
                    <p class="text-sm font-bold text-[#1c1921]">
                        {{ confirmedOrder.metodoPagamento === 'carta' ? 'Pagamento riuscito' : 'Da pagare al bancone' }}
                        · {{ formatPrice(confirmedOrder.total) }}
                    </p>
                    <p class="text-sm text-[#6e6878]">
                        <span v-if="confirmedOrder.ritiro === 'bancone'">
                            Ti avvisiamo quando puoi ritirare al bancone.
                        </span>
                        <span v-else>
                            Porteremo l'ordine al tavolo {{ confirmedOrder.numTavolo }}.
                        </span>
                    </p>
                </div>

                <button
                    type="button"
                    @click="showReceipt = !showReceipt"
                    class="w-full py-2.5 px-4 rounded-xl border border-[#e5e0ec] bg-white hover:bg-[#f2ecf8] text-sm font-semibold text-[#1c1921] transition"
                >
                    {{ showReceipt ? 'Nascondi scontrino' : 'Visualizza scontrino' }}
                </button>

                <!-- Scontrino espandibile -->
                <div v-if="showReceipt" class="rounded-xl bg-[#f8f7fa] border border-[#e5e0ec] p-3.5 text-sm space-y-2">
                    <div class="flex justify-between text-xs text-[#6e6878]">
                        <span>Ordine #{{ confirmedOrder.id }}</span>
                        <span>Ritiro previsto: {{ confirmedOrder.ora }}</span>
                    </div>
                    <ul class="space-y-1 pt-1 border-t border-[#e5e0ec]">
                        <li v-for="(item, idx) in confirmedOrder.items" :key="idx" class="flex justify-between">
                            <span>{{ item.qta }} × {{ item.nome }}</span>
                            <span class="font-semibold">{{ formatPrice(item.subtotale) }}</span>
                        </li>
                    </ul>
                    <div class="flex justify-between pt-2 border-t border-[#e5e0ec] font-bold">
                        <span>Totale</span>
                        <span class="text-[#5b3e7a]">{{ formatPrice(confirmedOrder.total) }}</span>
                    </div>
                </div>

                <div v-if="!auth.utente" class="pt-3 border-t border-[#e5e0ec] space-y-2.5">
                    <p class="text-xs text-[#6e6878]">
                        Vuoi ritrovare i tuoi scontrini? Puoi salvarli creando un account.
                    </p>
                    <router-link
                        to="/login"
                        class="block w-full text-center py-2.5 px-4 rounded-xl border border-[#e5e0ec] bg-white hover:bg-[#f2ecf8] text-sm font-semibold text-[#1c1921] transition"
                    >
                        Crea account
                    </router-link>
                </div>

                <router-link
                    to="/menu"
                    class="block w-full text-center text-xs font-semibold text-[#5b3e7a] hover:underline pt-1"
                >
                    ← Torna al menù
                </router-link>
            </div>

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

            <!-- Stato 3: RIEPILOGO ORDINE -->
            <form v-else @submit.prevent="submitOrder" class="space-y-5">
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
                            @click="ritiro = 'tavolo'"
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
                    <p class="text-xs text-[#6e6878]">
                        Al tavolo ti chiederemo il numero. Al bancone ti avvisiamo quando è pronto.
                    </p>

                    <div v-if="ritiro === 'tavolo'" class="pt-1">
                        <label for="num-tavolo" class="block text-xs font-semibold text-[#6e6878] mb-1">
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
                </fieldset>

                <!-- Quando -->
                <fieldset class="space-y-2">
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
                            Orario di ritiro
                        </label>
                        <input
                            id="ora-ritiro"
                            v-model="oraProgrammata"
                            type="time"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                        />
                    </div>
                </fieldset>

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
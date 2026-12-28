import { formatPrice } from '../utils.js';

export default {
    props: {
        order: { type: Object, required: true },
        isLoggedIn: { type: Boolean, default: false }
    },

    data() {
        return {
            showReceipt: false
        };
    },

    methods: {
        formatPrice
    },

    template: /*html*/ `
        <div class="border border-border rounded-2xl p-5 sm:p-6 bg-white space-y-5">
            <!-- Intestazione conferma -->
            <div class="flex items-start gap-3">
                <span
                    class="w-9 h-9 rounded-full bg-[#e6f4ee] text-[#2e7d5b] flex items-center justify-center font-bold shrink-0"
                    aria-hidden="true"
                >✓</span>
                <div class="space-y-0.5">
                    <h1 class="text-lg font-bold text-ink">
                        Ordine #{{ order.id }} ricevuto!
                    </h1>
                    <p class="text-sm text-muted">
                        <template v-if="order.ritiro === 'bancone'">
                            Ritiro al bancone{{ order.daAsporto ? " (d'asporto)" : '' }} per le <strong>{{ order.ora }}</strong>.
                        </template>
                        <template v-else>
                            Servito al tavolo <strong>{{ order.numTavolo }}</strong> per le <strong>{{ order.ora }}</strong>.
                        </template>
                    </p>
                </div>
            </div>

            <!-- Scontrino -->
            <div class="rounded-xl bg-surface border border-border p-4 text-sm space-y-2.5">
                <div class="flex justify-between text-xs text-muted">
                    <span>Pagamento: {{ order.metodoPagamento === 'carta' ? 'Carta' : 'In cassa al ritiro' }}</span>
                    <span>#{{ order.id }}</span>
                </div>

                <ul class="space-y-1.5 pt-2 border-t border-border">
                    <li v-for="(item, idx) in order.items" :key="idx" class="flex justify-between text-ink">
                        <span>{{ item.nome }} <span class="text-muted">x{{ item.qta }}</span></span>
                        <span class="font-medium">{{ formatPrice(item.subtotale) }}</span>
                    </li>
                </ul>

                <div class="flex justify-between pt-2.5 border-t border-border font-bold">
                    <span class="text-ink">Totale</span>
                    <span class="text-primary">{{ formatPrice(order.total) }}</span>
                </div>
            </div>

            <!-- Azioni principali -->
            <div class="space-y-2">
                <router-link
                    to="/my-orders"
                    class="block w-full text-center py-2.5 px-4 rounded-xl bg-primary hover:bg-[#462d61] text-white text-sm font-semibold transition"
                >
                    Vai ai miei ordini
                </router-link>
                <router-link
                    to="/"
                    class="block w-full text-center py-2.5 px-4 rounded-xl border border-border bg-white hover:bg-[#f2ecf8] text-sm font-semibold text-ink transition"
                >
                    ← Torna al menù
                </router-link>
            </div>
        </div>
    `
};

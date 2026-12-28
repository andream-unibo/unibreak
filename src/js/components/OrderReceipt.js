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
        formatPrice,
    },

    template: /*html*/ `
        <div class="border border-border rounded-2xl p-5 bg-white space-y-4">
            <div class="space-y-1.5">
                <h1 class="text-lg font-bold text-ink flex items-center gap-2">
                    <span class="text-primary" aria-hidden="true">✓</span>
                    Ordine confermato
                </h1>
                <p class="text-sm font-bold text-ink">
                    {{ order.metodoPagamento === 'carta' ? 'Pagamento riuscito' : 'Da pagare al bancone' }}
                    · {{ formatPrice(order.total) }}
                </p>
                <p class="text-sm text-muted">
                    <span v-if="order.ritiro === 'bancone'">
                        Ti avvisiamo quando puoi ritirare al bancone ({{ order.daAsporto ? 'da portare via' : 'da mangiare qui' }}).
                    </span>
                    <span v-else>
                        Porteremo l'ordine al tavolo {{ order.numTavolo }}.
                    </span>
                </p>
            </div>

            <button
                type="button"
                @click="showReceipt = !showReceipt"
                class="w-full py-2.5 px-4 rounded-xl border border-border bg-white hover:bg-[#f2ecf8] text-sm font-semibold text-ink transition"
            >
                {{ showReceipt ? 'Nascondi scontrino' : 'Visualizza scontrino' }}
            </button>

            <div v-if="showReceipt" class="rounded-xl bg-surface border border-border p-3.5 text-sm space-y-2">
                <div class="flex justify-between text-xs text-muted">
                    <span>Ordine #{{ order.id }}</span>
                    <span>Ritiro previsto: {{ order.ora }}</span>
                </div>
                <ul class="space-y-1 pt-1 border-t border-border">
                    <li v-for="(item, idx) in order.items" :key="idx" class="flex justify-between">
                        <span>{{ item.qta }} × {{ item.nome }}</span>
                        <span class="font-semibold">{{ formatPrice(item.subtotale) }}</span>
                    </li>
                </ul>
                <div class="flex justify-between pt-2 border-t border-border font-bold">
                    <span>Totale</span>
                    <span class="text-primary">{{ formatPrice(order.total) }}</span>
                </div>
            </div>

            <div v-if="!isLoggedIn" class="pt-3 border-t border-border space-y-2.5">
                <p class="text-xs text-muted">
                    Vuoi ritrovare i tuoi scontrini? Puoi salvarli creando un account.
                </p>
                <router-link
                    to="/login"
                    class="block w-full text-center py-2.5 px-4 rounded-xl border border-border bg-white hover:bg-[#f2ecf8] text-sm font-semibold text-ink transition"
                >
                    Crea account
                </router-link>
            </div>

            <router-link
                to="/"
                class="block w-full text-center text-xs font-semibold text-primary hover:underline pt-1"
            >
                ← Torna al menù
            </router-link>
        </div>
    `
};
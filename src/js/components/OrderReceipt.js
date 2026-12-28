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

    template: `
        <div class="border border-[#e5e0ec] rounded-2xl p-5 sm:p-6 bg-white space-y-5">
            <!-- Intestazione conferma -->
            <div class="flex items-start gap-3">
                <span
                    class="w-9 h-9 rounded-full bg-[#e6f4ee] text-[#2e7d5b] flex items-center justify-center text-base font-bold shrink-0"
                    aria-hidden="true"
                >
                    ✓
                </span>
                <div class="space-y-0.5">
                    <h1 class="text-xl font-bold text-[#1c1921] leading-tight">
                        Ordine confermato
                    </h1>
                    <p class="text-sm font-semibold text-[#1c1921]">
                        {{ order.metodoPagamento === 'carta' ? 'Pagamento riuscito' : 'Da pagare al bancone' }}
                        · <span class="text-[#5b3e7a]">{{ formatPrice(order.total) }}</span>
                    </p>
                </div>
            </div>

            <!-- Ticket Numero Ordine e Ritiro -->
            <div class="rounded-xl bg-[#f8f7fa] border border-[#e5e0ec] px-4 py-3.5 flex items-center justify-between">
                <div>
                    <p class="text-[11px] font-semibold uppercase tracking-wider text-[#6e6878]">
                        Numero ordine
                    </p>
                    <p class="text-3xl font-extrabold tracking-tight text-[#5b3e7a] leading-none mt-1">
                        #{{ String(order.id).padStart(3, '0') }}
                    </p>
                </div>
                <div class="text-right">
                    <p class="text-[11px] font-semibold uppercase tracking-wider text-[#6e6878]">
                        Ritiro previsto
                    </p>
                    <p class="text-lg font-bold text-[#1c1921] leading-none mt-1.5">
                        {{ order.ora }}
                    </p>
                </div>
            </div>

            <p class="text-sm text-[#6e6878]">
                <span v-if="order.ritiro === 'bancone'">
                    Ti avvisiamo quando puoi ritirare al bancone ({{ order.daAsporto ? 'da portare via' : 'da mangiare qui' }}).
                </span>
                <span v-else>
                    Porteremo l'ordine al tavolo <strong>{{ order.numTavolo }}</strong>.
                </span>
            </p>

            <!-- Scontrino -->
            <div class="space-y-3">
                <button
                    type="button"
                    @click="showReceipt = !showReceipt"
                    class="w-full py-2.5 px-4 rounded-xl border border-[#e5e0ec] bg-white hover:bg-[#f2ecf8] hover:border-[#5b3e7a] text-sm font-semibold text-[#1c1921] transition"
                >
                    {{ showReceipt ? 'Nascondi scontrino' : 'Visualizza scontrino' }}
                </button>

                <div v-if="showReceipt" class="rounded-xl bg-[#f8f7fa] border border-[#e5e0ec] p-4 text-sm space-y-2">
                    <div class="flex justify-between text-xs text-[#6e6878]">
                        <span>Ordine #{{ String(order.id).padStart(3, '0') }}</span>
                        <span>Ritiro previsto: {{ order.ora }}</span>
                    </div>
                    <ul class="space-y-1.5 pt-2 border-t border-[#e5e0ec]">
                        <li v-for="(item, idx) in order.items" :key="idx" class="flex justify-between">
                            <span class="text-[#1c1921]">{{ item.qta }} × {{ item.nome }}</span>
                            <span class="font-semibold text-[#1c1921]">{{ formatPrice(item.subtotale) }}</span>
                        </li>
                    </ul>
                    <div class="flex justify-between pt-2 border-t border-[#e5e0ec] font-bold">
                        <span>Totale</span>
                        <span class="text-[#5b3e7a]">{{ formatPrice(order.total) }}</span>
                    </div>
                </div>
            </div>

            <!-- Box creazione account (solo ospiti) -->
            <div v-if="!isLoggedIn" class="rounded-xl bg-[#f2ecf8]/60 border border-[#e5e0ec] p-4 space-y-3">
                <p class="text-xs text-[#6e6878]">
                    Vuoi ritrovare i tuoi prossimi scontrini e seguire gli ordini? Crea un account in un attimo.
                </p>
                <router-link
                    to="/register"
                    class="block w-full text-center py-2.5 px-4 rounded-xl bg-[#5b3e7a] hover:bg-[#462d61] text-white text-sm font-semibold transition"
                >
                    Crea account
                </router-link>
                <p class="text-xs text-[#6e6878]">
                    Hai già un account?
                    <router-link to="/login" class="font-semibold text-[#5b3e7a] hover:underline">
                        Accedi
                    </router-link>
                </p>
            </div>
        </div>
    `
};
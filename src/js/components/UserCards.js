import { auth } from '../auth.js';
import { formatPrice } from '../utils.js';

export const UserCards = {
    data() {
        return {
            auth,
            catalogCards: [],
            catalogLoading: true,
            buyingId: null,
            catalogError: '',
            purchaseMessage: '',
            purchaseError: ''
        };
    },

    computed: {
        userBalance() {
            return Number(this.auth.user?.account_balance || 0);
        }
    },

    async mounted() {
        await this.loadCatalog();
    },

    methods: {
        formatPrice,

        getCardPrice(card) {
            return Number(card.price ?? card.prezzo ?? card.cost ?? 0);
        },

        async loadCatalog() {
            this.catalogLoading = true;
            this.catalogError = '';
            try {
                const res = await fetch('/api/cards');
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data.error || 'Impossibile caricare il catalogo tessere.');
                }
                this.catalogCards = Array.isArray(data) ? data : [];
            } catch (e) {
                this.catalogError = e.message || 'Errore nel caricamento del catalogo.';
            } finally {
                this.catalogLoading = false;
            }
        },

        async purchaseCard(card) {
            this.purchaseError = '';
            this.purchaseMessage = '';
            this.buyingId = card.card_id;

            try {
                const res = await fetch(`/api/cards/${card.card_id}/purchase`, {
                    method: 'POST'
                });
                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Errore durante l\'acquisto della tessera.');
                }

                if (data.account_balance !== undefined) {
                    this.auth.user.account_balance = Number(data.account_balance);
                }

                this.purchaseMessage = `Hai acquistato "${card.name}". La trovi nella sezione Tessere.`;
            } catch (e) {
                this.purchaseError = e.message || 'Errore durante l\'acquisto.';
            } finally {
                this.buyingId = null;
            }
        }
    },

    template: /*html*/ `
        <section class="w-full space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 class="text-lg font-bold text-ink">Acquista tessere</h2>
                    <p class="text-xs text-muted">Scegli una tessera prepagata da aggiungere al tuo account.</p>
                </div>
                <router-link
                    to="/cards"
                    class="text-xs font-semibold text-primary hover:underline"
                >
                    Vedi tessere attive →
                </router-link>
            </div>

            <p
                v-if="purchaseMessage"
                class="text-xs font-semibold text-[#2e7d5b] bg-[#e6f4ee] px-3.5 py-2.5 rounded-xl"
            >
                {{ purchaseMessage }}
            </p>
            <p
                v-if="purchaseError"
                role="alert"
                class="text-xs font-semibold text-danger bg-[#fdf2f4] border border-[#f0c9d1] px-3.5 py-2.5 rounded-xl"
            >
                {{ purchaseError }}
            </p>

            <p v-if="catalogLoading" class="text-sm text-muted py-2">Caricamento tessere disponibili...</p>
            <p v-else-if="catalogError" role="alert" class="text-sm font-semibold text-danger">{{ catalogError }}</p>

            <p
                v-else-if="catalogCards.length === 0"
                class="rounded-2xl border border-dashed border-border bg-white p-6 text-center text-sm text-muted"
            >
                Nessuna tessera disponibile al momento.
            </p>

            <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <article
                    v-for="card in catalogCards"
                    :key="card.card_id"
                    class="border border-border rounded-2xl p-4 bg-white flex flex-col justify-between gap-4"
                >
                    <div class="space-y-1.5">
                        <div class="flex items-start justify-between gap-2">
                            <h3 class="text-base font-bold text-ink">{{ card.name }}</h3>
                            <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#f2ecf8] text-primary shrink-0">
                                {{ card.stamp_count }} bollini
                            </span>
                        </div>
                        <p v-if="card.description" class="text-xs text-muted">
                            {{ card.description }}
                        </p>
                        <p class="text-lg font-extrabold text-primary pt-1">
                            {{ formatPrice(getCardPrice(card)) }}
                        </p>
                    </div>

                    <div class="space-y-1.5">
                        <button
                            type="button"
                            @click="purchaseCard(card)"
                            :disabled="userBalance < getCardPrice(card) || buyingId === card.card_id"
                            class="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-[#462d61] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition"
                        >
                            {{ buyingId === card.card_id
                                ? 'Acquisto in corso...'
                                : 'Acquista · ' + formatPrice(getCardPrice(card)) }}
                        </button>
                        <p v-if="userBalance < getCardPrice(card)" class="text-[11px] text-muted text-center">
                            Saldo insufficiente: ricarica il conto sopra.
                        </p>
                    </div>
                </article>
            </div>
        </section>
    `
};
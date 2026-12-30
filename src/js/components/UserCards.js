import { auth } from '../auth.js';
import { loadMyCards } from '../data.js';
import { formatPrice } from '../utils.js';

export const UserCards = {
    data() {
        return {
            auth,
            activeTab: 'owned', // 'owned' | 'catalog'
            cards: [],
            catalogCards: [],
            stampCounts: {},
            activeQrCard: null,
            activeQrCount: 1,
            loading: true,
            catalogLoading: false,
            buyingId: null,
            error: '',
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
        await this.loadCards();
    },

    methods: {
        formatPrice,

        getCardPrice(card) {
            return Number(card.price ?? card.prezzo ?? card.cost ?? 0);
        },

        async setTab(tab) {
            this.activeTab = tab;
            this.catalogError = '';
            this.purchaseError = '';
            if (tab === 'catalog') {
                this.purchaseMessage = '';
                if (this.catalogCards.length === 0) {
                    await this.loadCatalog();
                }
            }
        },

        async loadCards() {
            this.error = '';
            try {
                this.cards = await loadMyCards();
                for (const card of this.cards) {
                    if (!this.stampCounts[card.purchased_card_id]) {
                        this.stampCounts[card.purchased_card_id] = 1;
                    }
                }
            } catch (e) {
                this.error = e.message || 'Errore nel caricamento delle tessere.';
            } finally {
                this.loading = false;
            }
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

                await this.loadCards();
                this.activeTab = 'owned';
                this.purchaseMessage = `Hai acquistato "${card.name}".`;
            } catch (e) {
                this.purchaseError = e.message || 'Errore durante l\'acquisto.';
            } finally {
                this.buyingId = null;
            }
        },

        usedStamps(card) {
            return Number(card.stamp_count) - Number(card.remaining_stamps);
        },

        async openQr(card) {
            const count = this.stampCounts[card.purchased_card_id] || 1;
            this.activeQrCard = card;
            this.activeQrCount = count;
            await this.$nextTick();
            const container = this.$refs.qrBox;
            if (!container) return;
            container.innerHTML = '';
            new QRCode(container, {
                text: JSON.stringify({
                    purchased_card_id: card.purchased_card_id,
                    qty: count
                }),
                width: 180,
                height: 180
            });
        },

        async closeQr() {
            this.activeQrCard = null;
            await this.loadCards();
        }
    },

    template: /*html*/ `
        <section class="w-full space-y-4">
            <!-- Intestazione + Switch Tab -->
            <div class="flex flex-wrap items-center justify-between gap-3">
                <h2 class="text-lg font-bold text-ink">Le tue tessere</h2>

                <div class="inline-flex rounded-xl border border-border bg-surface p-1 gap-1">
                    <button
                        type="button"
                        @click="setTab('owned')"
                        :class="[
                            'px-3 py-1.5 rounded-lg text-xs font-semibold transition',
                            activeTab === 'owned'
                                ? 'bg-primary text-white'
                                : 'text-muted hover:text-ink'
                        ]"
                    >
                        Attive ({{ cards.length }})
                    </button>
                    <button
                        type="button"
                        @click="setTab('catalog')"
                        :class="[
                            'px-3 py-1.5 rounded-lg text-xs font-semibold transition',
                            activeTab === 'catalog'
                                ? 'bg-primary text-white'
                                : 'text-muted hover:text-ink'
                        ]"
                    >
                        + Nuova tessera
                    </button>
                </div>
            </div>

            <!-- Feedback acquisto -->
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

            <!-- TAB 1: TESSERE ATTIVE -->
            <template v-if="activeTab === 'owned'">
                <p v-if="loading" class="text-sm text-muted py-2">Caricamento tessere...</p>
                <p v-else-if="error" role="alert" class="text-sm font-semibold text-danger">{{ error }}</p>

                <div
                    v-else-if="cards.length === 0"
                    class="rounded-2xl border border-dashed border-border bg-white p-6 text-center"
                >
                    <p class="text-sm text-muted">
                        Non hai ancora nessuna tessera attiva. Vai su <strong class="text-ink">+ Nuova tessera</strong> per acquistarne una.
                    </p>
                </div>

                <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <article
                        v-for="card in cards"
                        :key="card.purchased_card_id"
                        class="border border-border rounded-2xl p-4 bg-white flex flex-col justify-between gap-3"
                    >
                        <div>
                            <div class="flex items-start justify-between gap-2 mb-1">
                                <h3 class="text-base font-bold text-ink">{{ card.name }}</h3>
                                <span
                                    :class="[
                                        'text-xs font-semibold px-2.5 py-0.5 rounded-full shrink-0',
                                        Number(card.remaining_stamps) > 0
                                            ? 'bg-[#f2ecf8] text-primary'
                                            : 'bg-surface text-muted'
                                    ]"
                                >
                                    {{ card.remaining_stamps }}/{{ card.stamp_count }}
                                </span>
                            </div>

                            <p v-if="card.description || card.descrizione" class="text-xs text-muted mb-3">
                                {{ card.description || card.descrizione }}
                            </p>

                            <div class="relative w-full h-40 bg-surface rounded-xl overflow-hidden border border-border">
                                <img
                                    v-if="card.image_path"
                                    :src="card.image_path"
                                    :alt="card.name"
                                    class="w-full h-full object-cover block"
                                />
                                <div class="absolute inset-0 grid grid-cols-5 place-content-center gap-2 p-3 bg-black/30">
                                    <span
                                        v-for="n in Number(card.stamp_count)"
                                        :key="n"
                                        class="w-7 h-7 rounded-full border-2 border-white inline-flex items-center justify-center font-bold text-xs"
                                        :class="n <= usedStamps(card) ? 'bg-primary text-white' : 'bg-white/90 text-[#1c1921]'"
                                    >
                                        {{ n <= usedStamps(card) ? '✓' : n }}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div class="space-y-2">
                            <p class="text-xs text-muted">
                                Bollini residui: <strong class="text-ink">{{ card.remaining_stamps }} / {{ card.stamp_count }}</strong>
                            </p>
                            <div class="flex gap-2">
                                <select
                                    v-if="Number(card.remaining_stamps) > 0"
                                    v-model.number="stampCounts[card.purchased_card_id]"
                                    class="border border-border rounded-xl px-2.5 py-2 text-sm bg-white text-ink"
                                    aria-label="Quantità bollini da usare"
                                >
                                    <option v-for="n in Number(card.remaining_stamps)" :key="n" :value="n">
                                        {{ n }}
                                    </option>
                                </select>
                                <button
                                    type="button"
                                    :disabled="Number(card.remaining_stamps) <= 0"
                                    @click="openQr(card)"
                                    class="flex-1 py-2 px-4 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-[#462d61] disabled:opacity-40 disabled:cursor-not-allowed transition"
                                >
                                    {{ Number(card.remaining_stamps) > 0 ? 'Usa bollini' : 'Tessera esaurita' }}
                                </button>
                            </div>
                        </div>
                    </article>
                </div>
            </template>

            <!-- TAB 2: CATALOGO NUOVE TESSERE -->
            <template v-else>
                <p v-if="catalogLoading" class="text-sm text-muted py-2">Caricamento catalogo...</p>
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
            </template>

            <!-- MODALE QR CODE -->
            <div
                v-if="activeQrCard"
                class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
            >
                <div class="bg-white border border-border p-6 rounded-2xl text-center w-full max-w-xs shadow-lg space-y-4">
                    <div>
                        <h4 class="text-lg font-bold text-ink">Mostra il QR al gestore</h4>
                        <p class="text-xs text-muted mt-1">{{ activeQrCard.name }} (x{{ activeQrCount }})</p>
                    </div>
                    <div class="inline-block p-3 rounded-xl bg-white">
                        <div ref="qrBox"></div>
                    </div>
                    <div class="flex gap-2 justify-center">
                        <button
                            type="button"
                            @click="loadCards"
                            class="flex-1 py-2 px-3 rounded-xl border border-border bg-surface text-ink text-xs font-semibold transition"
                        >
                            Aggiorna stato
                        </button>
                        <button
                            type="button"
                            @click="closeQr"
                            class="flex-1 py-2 px-3 rounded-xl bg-primary hover:bg-[#462d61] text-white text-xs font-semibold transition"
                        >
                            Chiudi
                        </button>
                    </div>
                </div>
            </div>
        </section>
    `
};
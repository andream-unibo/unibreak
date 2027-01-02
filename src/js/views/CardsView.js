import { loadMyCards } from '../data.js';
import { UserCards } from '../components/UserCards.js';

export const CardsView = {
    components: { UserCards },

    data() {
        return {
            cards: [],
            stampCounts: {},
            activeQrCard: null,
            activeQrCount: 1,
            showShopModal: false,
            loading: true,
            error: ''
        };
    },

    async mounted() {
        await this.loadCards();
    },

    methods: {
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
        <section class="space-y-5">
            <header class="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 class="text-2xl font-bold text-ink">Le tue tessere</h1>
                    <p class="text-sm text-muted">Mostra il QR al gestore per usare i tuoi bollini.</p>
                </div>
                <button
                    type="button"
                    @click="showShopModal = true"
                    class="px-3.5 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-primary hover:underline"
                >
                    + Acquista tessere
                </button>
            </header>

            <p v-if="loading" class="text-sm text-muted py-2">Caricamento tessere...</p>
            <p v-else-if="error" role="alert" class="text-sm font-semibold text-danger">{{ error }}</p>

            <div
                v-else-if="cards.length === 0"
                class="rounded-2xl border border-dashed border-border bg-white p-6 text-center space-y-3"
            >
                <p class="text-sm text-muted">Non hai ancora nessuna tessera attiva.</p>
                <button
                    type="button"
                    @click="showShopModal = true"
                    class="inline-block px-4 py-2 rounded-xl bg-primary hover:bg-[#462d61] text-white text-sm font-semibold transition"
                >
                    Acquista una tessera
                </button>
            </div>

            <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <article
                    v-for="card in cards"
                    :key="card.purchased_card_id"
                    class="border border-border rounded-2xl p-4 bg-white flex flex-col justify-between gap-3"
                >
                    <div>
                        <div class="flex items-start justify-between gap-2 mb-1">
                            <h2 class="text-base font-bold text-ink">{{ card.name }}</h2>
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
                                    :class="n <= usedStamps(card) ? 'bg-primary text-white' : 'bg-white/90 text-black'"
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

            <!-- MODALE QR CODE -->
            <div
                v-if="activeQrCard"
                class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
            >
                <div class="bg-white border border-border p-6 rounded-2xl text-center w-full max-w-xs shadow-lg space-y-4">
                    <div>
                        <h3 class="text-lg font-bold text-ink">Mostra il QR al gestore</h3>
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

            <!-- MODALE ACQUISTA TESSERE -->
            <div
                v-if="showShopModal"
                @click.self="showShopModal = false"
                class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
            >
                <div class="bg-white border border-border p-5 sm:p-6 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-lg space-y-4">
                    <div class="flex items-start justify-between gap-3">
                        <div>
                            <h3 class="text-lg font-bold text-ink">Acquista tessere</h3>
                            <p class="text-xs text-muted mt-0.5">Scegli una tessera prepagata da aggiungere al tuo account.</p>
                        </div>
                        <button
                            type="button"
                            @click="showShopModal = false"
                            aria-label="Chiudi"
                            class="px-2.5 py-1 rounded-lg border border-border bg-surface text-ink text-xs font-semibold hover:border-primary hover:text-primary transition"
                        >
                            ✕
                        </button>
                    </div>

                    <user-cards @purchased="loadCards"></user-cards>
                </div>
            </div>
        </section>
    `
};
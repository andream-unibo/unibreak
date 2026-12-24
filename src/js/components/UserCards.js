import { caricaMieTessere } from '../data.js';

export const UserCards = {
    data() {
        return {
            cards: [],
            stampCounts: {},
            activeQrCard: null,
            activeQrCount: 1,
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
                this.cards = await caricaMieTessere();
                for (const card of this.cards) {
                    if (!this.stampCounts[card.id_tessera_acquistata]) {
                        this.stampCounts[card.id_tessera_acquistata] = 1;
                    }
                }
            } catch (e) {
                this.error = e.message;
            } finally {
                this.loading = false;
            }
        },
        usedStamps(card) {
            return Number(card.numero_bollini) - Number(card.bollini_residui);
        },
        async openQr(card) {
            const count = this.stampCounts[card.id_tessera_acquistata] || 1;
            this.activeQrCard = card;
            this.activeQrCount = count;
            await this.$nextTick();
            const container = this.$refs.qrBox;
            if (!container) return;
            container.innerHTML = '';
            new QRCode(container, {
                text: JSON.stringify({
                    id_tessera_acquistata: card.id_tessera_acquistata,
                    qta: count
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
        <section class="w-full">
            <h3 class="text-xl font-bold mb-4">Le tue tessere</h3>
            <p v-if="loading" class="text-gray-500">Caricamento tessere...</p>
            <p v-else-if="error" class="text-red-600 font-medium">{{ error }}</p>
            <p v-else-if="cards.length === 0" class="text-gray-500">Non hai ancora acquistato nessuna tessera.</p>

            <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <article
                    v-for="card in cards"
                    :key="card.id_tessera_acquistata"
                    class="border border-gray-200 rounded-xl p-4 bg-white shadow-sm flex flex-col justify-between"
                >
                    <div>
                        <h4 class="text-lg font-semibold">{{ card.nome }}</h4>
                        <p class="text-sm text-gray-600 mb-3">{{ card.descrizione }}</p>

                        <div class="relative w-full h-44 bg-gray-100 rounded-lg overflow-hidden">
                            <img
                                v-if="card.percorso_immagine"
                                :src="card.percorso_immagine"
                                :alt="card.nome"
                                class="w-full h-full object-cover block"
                            />
                            <div class="absolute inset-0 grid grid-cols-5 place-content-center gap-2 p-3 bg-black/25">
                                <span
                                    v-for="n in Number(card.numero_bollini)"
                                    :key="n"
                                    class="w-7 h-7 rounded-full border-2 border-white inline-flex items-center justify-center font-bold text-xs"
                                    :class="n <= usedStamps(card) ? 'bg-green-600 text-white' : 'bg-white/85 text-gray-800'"
                                >
                                    {{ n <= usedStamps(card) ? '✓' : n }}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div class="mt-3">
                        <p class="text-sm text-gray-700 mb-2">
                            Bollini residui: <strong>{{ card.bollini_residui }} / {{ card.numero_bollini }}</strong>
                        </p>
                        <div class="flex gap-2">
                            <select
                                v-if="Number(card.bollini_residui) > 0"
                                v-model.number="stampCounts[card.id_tessera_acquistata]"
                                class="border border-gray-300 rounded-lg px-2 py-2 text-sm bg-white"
                                aria-label="Quantità bollini da usare"
                            >
                                <option v-for="n in Number(card.bollini_residui)" :key="n" :value="n">
                                    {{ n }}
                                </option>
                            </select>
                            <button
                                type="button"
                                :disabled="Number(card.bollini_residui) <= 0"
                                @click="openQr(card)"
                                class="flex-1 py-2 px-4 rounded-lg font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                            >
                                {{ Number(card.bollini_residui) > 0 ? 'Usa bollini' : 'Tessera esaurita' }}
                            </button>
                        </div>
                    </div>
                </article>
            </div>

            <div
                v-if="activeQrCard"
                class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
            >
                <div class="bg-white p-6 rounded-xl text-center w-full max-w-xs shadow-lg">
                    <h4 class="text-lg font-semibold">Mostra il QR al gestore</h4>
                    <p class="text-sm text-gray-600 mt-1">{{ activeQrCard.nome }} (x{{ activeQrCount }})</p>
                    <div ref="qrBox" class="inline-block my-4"></div>
                    <div class="flex gap-2 justify-center">
                        <button
                            type="button"
                            @click="loadCards"
                            class="flex-1 py-2 px-3 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800 text-sm font-medium"
                        >
                            Aggiorna stato
                        </button>
                        <button
                            type="button"
                            @click="closeQr"
                            class="flex-1 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
                        >
                            Chiudi
                        </button>
                    </div>
                </div>
            </div>
        </section>
    `
};

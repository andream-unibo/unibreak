import {
    loadCompleteProducts,
    loadCategories,
    updateProductQuantity,
    createProduct,
    changes,
    createDiscount
} from '../data.js';
import { formatPrice } from '../utils.js';

export const ProductsView = {
    data() {
        return {
            prodotti: [],
            categorieDisponibili: [],
            caricamento: true,
            errore: '',
            mostraFormProdotto: false,
            nuovoProdotto: {
                nome: '',
                prezzo_base: 0,
                quantita_disponibile: 0,
                immagine: null,
                categorie: []
            },
            prodottoScontoId: null,
            nuovoSconto: {
                percentuale: 10,
                data_inizio: '',
                data_fine: ''
            }
        };
    },
    computed: {
        versioneModifiche() {
            return changes.value;
        }
    },
    watch: {
        versioneModifiche() {
            this.carica();
        }
    },
    async mounted() {
        await this.carica();
    },
    methods: {
        calcolaPrezzoScontato(prezzo, percentuale) {
            const p = Number(prezzo);
            const perc = Number(percentuale);
            return p - (p * perc / 100);
        },
        apriFormSconto(prodotto) {
            const oggi = new Date().toISOString().split('T')[0];
            this.prodottoScontoId = prodotto.id;
            this.nuovoSconto = {
                percentuale: 10,
                data_inizio: oggi,
                data_fine: oggi
            };
        },
        chiudiFormSconto() {
            this.prodottoScontoId = null;
        },
        async salvaSconto(prodotto) {
            try {
                await createDiscount({
                    product_id: prodotto.id,
                    percentage: this.nuovoSconto.percentuale,
                    start_date: this.nuovoSconto.data_inizio,
                    end_date: this.nuovoSconto.data_fine
                });
                this.chiudiFormSconto();
            } catch (e) {
                alert('Errore durante il salvataggio dello sconto: ' + e.message);
            }
        },
        async apriFormProdotto() {
            this.errore = '';
            this.mostraFormProdotto = true;
            // Carica le categorie solo se non le hai già scaricate
            if (!this.categorieDisponibili.length) {
                try {
                    this.categorieDisponibili = await loadCategories();
                } catch (e) {
                    this.errore = e.message;
                }
            }
        },
        chiudiFormProdotto() {
            this.mostraFormProdotto = false;
            this.nuovoProdotto = {
                nome: '',
                descrizione: '',
                prezzo_base: 0,
                quantita: 0,
                categorie: []
            };
        },
        async salvaProdotto() {
            this.errore = '';
            try {
                await createProduct({
                    name: this.nuovoProdotto.nome,
                    base_price: this.nuovoProdotto.prezzo_base,
                    available_quantity: this.nuovoProdotto.quantita_disponibile,
                    image: this.nuovoProdotto.immagine,
                    categories: this.nuovoProdotto.categorie
                });
                this.chiudiFormProdotto();
            } catch (e) {
                this.errore = e.message;
            }
        },
        async carica() {
            this.caricamento = true;
            this.errore = null;
            try {
                this.prodotti = await loadCompleteProducts();
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Impossibile caricare i prodotti.';
            } finally {
                this.caricamento = false;
            }
        },
        formatPrice,
        incrementa(p) {
            p.newQuantity++;
        },
        decrementa(p) {
            if (p.newQuantity > 0) {
                p.newQuantity--;
            }
        },
        async applicaQuantita(p) {
            try {
                await updateProductQuantity(p.id, p.newQuantity);
                p.quantity = p.newQuantity; // allinea il valore salvato
            } catch (e) {
                this.errore = e.message;
            }
        },
        selezionaImmagine(event) {
            this.nuovoProdotto.immagine = event.target.files[0] || null;
        }
    },
    template: /* html */ `
        <section class="space-y-5">
            <header class="flex items-center justify-between gap-3">
                <h2 class="text-2xl font-bold text-ink tracking-tight">Lista Prodotti</h2>
                <button
                    type="button"
                    @click="apriFormProdotto"
                    class="bg-primary hover:bg-[#462d61] active:scale-[0.98] text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition whitespace-nowrap"
                >
                    + Aggiungi prodotto
                </button>
            </header>

            <form
                v-if="mostraFormProdotto"
                @submit.prevent="salvaProdotto"
                class="bg-surface border border-border rounded-2xl p-5 space-y-4"
            >
                <h3 class="text-lg font-bold text-ink">Nuovo prodotto</h3>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div class="sm:col-span-2">
                        <label for="nome" class="block text-xs font-semibold text-ink mb-1">Nome</label>
                        <input
                            id="nome"
                            type="text"
                            v-model.trim="nuovoProdotto.nome"
                            required
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>

                    <div>
                        <label for="prezzo" class="block text-xs font-semibold text-ink mb-1">Prezzo (€)</label>
                        <input
                            id="prezzo"
                            type="number"
                            step="0.01"
                            min="0"
                            v-model.number="nuovoProdotto.prezzo_base"
                            required
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>

                    <div>
                        <label for="quantita" class="block text-xs font-semibold text-ink mb-1">Quantità disponibile</label>
                        <input
                            id="quantita"
                            type="number"
                            min="0"
                            v-model.number="nuovoProdotto.quantita_disponibile"
                            required
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>

                    <div class="sm:col-span-2">
                        <label for="immagine" class="block text-xs font-semibold text-ink mb-1">Immagine (JPG, PNG, WebP - opzionale)</label>
                        <input
                            id="immagine"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            @change="selezionaImmagine"
                            class="w-full text-sm text-muted file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#ebe4f5] file:text-primary hover:file:bg-[#dfd4ef]"
                        />
                    </div>
                </div>

                <fieldset class="space-y-2">
                    <legend class="text-xs font-semibold text-ink">Categorie</legend>
                    <p v-if="!categorieDisponibili.length" class="text-sm text-muted">Nessuna categoria disponibile.</p>
                    <div class="flex flex-wrap gap-2">
                        <label
                            v-for="c in categorieDisponibili"
                            :key="c.id"
                            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-white text-xs font-medium text-ink cursor-pointer hover:bg-green-50"
                        >
                            <input type="checkbox" :value="c.id" v-model="nuovoProdotto.categorie" class="accent-primary" />
                            {{ c.name }}
                        </label>
                    </div>
                </fieldset>

                <div class="flex gap-2 pt-1">
                    <button
                        type="submit"
                        class="bg-primary hover:bg-[#462d61] text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
                    >
                        Salva prodotto
                    </button>
                    <button
                        type="button"
                        @click="chiudiFormProdotto"
                        class="bg-white hover:bg-surface text-muted border border-border text-sm font-semibold px-4 py-2 rounded-xl transition"
                    >
                        Annulla
                    </button>
                </div>
            </form>

            <p v-if="caricamento" class="text-sm text-muted text-center py-6">Caricamento prodotti...</p>
            <p
                v-else-if="errore"
                role="alert"
                class="bg-[#fdf2f4] text-danger border border-[#f0c9d1] rounded-xl px-4 py-3 text-sm font-medium"
            >
                {{ errore }}
            </p>
            <p
                v-else-if="!prodotti.length"
                class="bg-white border border-dashed border-border rounded-xl p-6 text-center text-muted text-sm"
            >
                Nessun prodotto disponibile.
            </p>

            <ul v-else class="list-none p-0 m-0 flex flex-col gap-3">
                <li
                    v-for="p in prodotti"
                    :key="p.id"
                    class="bg-white border border-border rounded-2xl p-4 transition hover:border-[#cbbbe0] hover:shadow-[0_4px_12px_rgba(76,53,117,0.06)]"
                >
                    <div class="flex flex-col sm:flex-row sm:items-center gap-4">
                        <!-- Immagine grande a sinistra -->
                        <div class="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-surface border border-border">
                            <img
                                v-if="p.image"
                                :src="p.image.startsWith('/') ? p.image : '/' + p.image"
                                :alt="p.name"
                                class="w-full h-full object-cover"
                            />
                            <div v-else class="w-full h-full flex items-center justify-center text-xs text-muted">
                                No img
                            </div>
                        </div>

                        <!-- Nome prodotto + categorie e sconto -->
                        <div class="flex-1 min-w-0 space-y-2">
                            <h3 class="text-lg sm:text-xl font-bold text-ink leading-tight truncate">
                                {{ p.name }}
                            </h3>

                            <div class="flex flex-wrap items-center gap-1.5">
                                <span
                                    v-for="cat in p.categories"
                                    :key="cat"
                                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800"
                                >
                                    {{ cat }}
                                </span>
                                <span
                                    v-if="!p.categories.length"
                                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface text-muted"
                                >
                                    Nessuna categoria
                                </span>

                                <span
                                    v-if="p.percentage !== null"
                                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700"
                                >
                                    -{{ p.percentage }}% ({{ p.startDate }} - {{ p.endDate }})
                                </span>
                                <button
                                    v-else
                                    type="button"
                                    @click="apriFormSconto(p)"
                                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition cursor-pointer"
                                >
                                    Sconta
                                </button>
                            </div>
                        </div>

                        <!-- Blocco prezzo (più a destra, non tutto a destra) -->
                        <div class="flex flex-row sm:flex-col items-baseline sm:items-end justify-start sm:justify-center gap-2 sm:gap-0.5 shrink-0 sm:mr-3">
                            <template v-if="p.percentage !== null">
                                <span class="text-base font-semibold text-muted line-through">
                                    {{ formatPrice(p.price) }}
                                </span>
                                <span class="text-sm font-bold text-ink">
                                    {{ formatPrice(calcolaPrezzoScontato(p.price, p.percentage)) }}
                                </span>
                            </template>
                            <template v-else>
                                <span class="text-base font-bold text-ink">
                                    {{ formatPrice(p.price) }}
                                </span>
                            </template>
                        </div>

                        <!-- Controlli quantità (tutto a destra) -->
                        <div class="flex flex-col sm:items-end gap-1.5 shrink-0">
                            <span class="text-xs text-muted">Quantità: <strong class="text-ink">{{ p.quantity }}</strong></span>
                            <div class="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    @click="decrementa(p)"
                                    :disabled="p.newQuantity <= 0"
                                    class="w-8 h-8 rounded-lg border border-border bg-white hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed text-ink font-bold transition"
                                >
                                    −
                                </button>
                                <span class="w-7 text-center text-sm font-semibold text-ink">{{ p.newQuantity }}</span>
                                <button
                                    type="button"
                                    @click="incrementa(p)"
                                    class="w-8 h-8 rounded-lg border border-border bg-white hover:bg-surface text-ink font-bold transition"
                                >
                                    +
                                </button>
                                <button
                                    type="button"
                                    @click="applicaQuantita(p)"
                                    :disabled="p.newQuantity === p.quantity"
                                    class="ml-1 px-3 py-1.5 rounded-lg bg-primary hover:bg-[#462d61] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition"
                                >
                                    Applica
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Form inline per aggiungere lo sconto al singolo prodotto -->
                    <form
                        v-if="prodottoScontoId === p.id"
                        @submit.prevent="salvaSconto(p)"
                        class="mt-4 pt-3 border-t border-border flex flex-wrap items-end gap-3"
                    >
                        <div>
                            <label class="block text-xs font-semibold text-ink mb-1">Percentuale (%)</label>
                            <input
                                type="number"
                                min="1"
                                max="100"
                                step="0.01"
                                v-model.number="nuovoSconto.percentuale"
                                required
                                class="w-24 px-3 py-1.5 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-ink mb-1">Inizio</label>
                            <input
                                type="date"
                                v-model="nuovoSconto.data_inizio"
                                required
                                class="px-3 py-1.5 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-ink mb-1">Fine</label>
                            <input
                                type="date"
                                v-model="nuovoSconto.data_fine"
                                :min="nuovoSconto.data_inizio"
                                required
                                class="px-3 py-1.5 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </div>
                        <span v-if="nuovoSconto.percentuale > 0" class="text-xs text-muted pb-2">
                            Anteprima: <strong class="text-ink">{{ formatPrice(calcolaPrezzoScontato(p.price, nuovoSconto.percentuale)) }}</strong>
                        </span>
                        <div class="flex gap-2 ml-auto">
                            <button
                                type="submit"
                                class="bg-primary hover:bg-[#462d61] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition"
                            >
                                Salva sconto
                            </button>
                            <button
                                type="button"
                                @click="chiudiFormSconto"
                                class="bg-white hover:bg-surface text-muted border border-border text-xs font-semibold px-3.5 py-2 rounded-lg transition"
                            >
                                Annulla
                            </button>
                        </div>
                    </form>
                </li>
            </ul>
        </section>
    `
};
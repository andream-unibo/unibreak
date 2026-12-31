import {
    loadCompleteProducts,
    loadCategories,
    changes
} from '../data.js';
import AddProductForm from '../components/AddProductForm.js';
import ProductManagerItem from '../components/ProductManagerItem.js';

export const ProductsView = {
    components: {
        AddProductForm,
        ProductManagerItem
    },
    data() {
        return {
            prodotti: [],
            categorieDisponibili: [],
            caricamento: true,
            errore: '',
            mostraFormProdotto: false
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

            <AddProductForm
                v-if="mostraFormProdotto"
                :categorie-disponibili="categorieDisponibili"
                @saved="chiudiFormProdotto"
                @cancel="chiudiFormProdotto"
                @error="errore = $event"
            />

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
                <ProductManagerItem
                    v-for="p in prodotti"
                    :key="p.id"
                    :product="p"
                    @error="errore = $event"
                />
            </ul>
        </section>
    `
};

import {
    loadCompleteProducts,
    loadCategories,
    updateProductQuantity,
    createProduct,
    changes,
    createDiscount
} from '../data.js';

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
        formattaPrezzo(prezzo) {
            return prezzo.toFixed(2).replace('.', ',') + ' €';
        },
        incrementa(p) {
            p.nuovaQuantita++;
        },
        decrementa(p) {
            if (p.nuovaQuantita > 0) {
                p.nuovaQuantita--;
            }
        },
        async applicaQuantita(p) {
            try {
                await updateProductQuantity(p.id, p.nuovaQuantita);
                p.quantita = p.nuovaQuantita; // allinea il valore salvato
            } catch (e) {
                this.errore = e.message;
            }
        },
        selezionaImmagine(event) {
            this.nuovoProdotto.immagine = event.target.files[0] || null;
        }
    },
    template: /* html */ `
        <section>
            <h2>Lista Prodotti</h2>

            <p v-if="caricamento" class="stato">Caricamento prodotti...</p>
            <p v-else-if="errore" class="errore" role="alert">{{ errore }}</p>
            <p v-else-if="!prodotti.length" class="stato">Nessun prodotto disponibile.</p>

            <li v-for="p in prodotti" :key="p.id">
    <img
        v-if="p.immagine"
        :src="p.immagine.startsWith('/') ? p.immagine : '/' + p.immagine"
        :alt="p.nome"
        style="width: 80px; height: 80px; object-fit: cover; border-radius: 6px; margin-right: 10px; vertical-align: middle;"
    />
    <strong>#{{ p.id }} {{ p.nome }}</strong>
    —
    <template v-if="p.percentuale !== null">
        <del style="color: #777; margin-right: 4px;">{{ formattaPrezzo(p.prezzo) }}</del>
        <strong>{{ formattaPrezzo(calcolaPrezzoScontato(p.prezzo, p.percentuale)) }}</strong>
    </template>
    <template v-else>
        {{ formattaPrezzo(p.prezzo) }}
    </template>

    | Categorie: {{ p.categorie.length ? p.categorie.join(', ') : 'Nessuna' }}

    <template v-if="p.percentuale !== null">
        | Sconto: -{{ p.percentuale }}% ({{ p.dataInizio }} - {{ p.dataFine }})
    </template>
    <template v-else>
        |
        <button type="button" @click="apriFormSconto(p)">
            Aggiungi sconto
        </button>
    </template>

    <!-- Form inline per aggiungere lo sconto al singolo prodotto -->
    <form
        v-if="prodottoScontoId === p.id"
        @submit.prevent="salvaSconto(p)"
        style="margin: 8px 0; padding: 8px; border: 1px solid #ccc; border-radius: 6px;"
    >
        <label>
            Percentuale (%):
            <input
                type="number"
                min="1"
                max="100"
                step="0.01"
                v-model.number="nuovoSconto.percentuale"
                required
            />
        </label>
        <label style="margin-left: 10px;">
            Inizio:
            <input type="date" v-model="nuovoSconto.data_inizio" required />
        </label>
        <label style="margin-left: 10px;">
            Fine:
            <input type="date" v-model="nuovoSconto.data_fine" :min="nuovoSconto.data_inizio" required />
        </label>
        <span style="margin-left: 10px; color: #555;" v-if="nuovoSconto.percentuale > 0">
            (Anteprima: {{ formattaPrezzo(calcolaPrezzoScontato(p.prezzo, nuovoSconto.percentuale)) }})
        </span>
        <div style="margin-top: 6px;">
            <button type="submit">Salva sconto</button>
            <button type="button" @click="chiudiFormSconto">Annulla</button>
        </div>
    </form>

    <div>
        Quantità attuale: {{ p.quantita }} |
        <button type="button" @click="decrementa(p)" :disabled="p.nuovaQuantita <= 0">-</button>
        <span> {{ p.nuovaQuantita }} </span>
        <button type="button" @click="incrementa(p)">+</button>
        <button
            type="button"
            @click="applicaQuantita(p)"
            :disabled="p.nuovaQuantita === p.quantita"
        >
            Applica
        </button>
    </div>
</li>

            <div class="azioni-fondo">
                <button type="button" @click="apriFormProdotto">Aggiungi prodotto</button>
            </div>

            <form v-if="mostraFormProdotto" @submit.prevent="salvaProdotto" class="form-nuovo-prodotto">
                <h3>Nuovo prodotto</h3>

                <div>
                    <label for="nome">Nome:</label>
                    <input id="nome" type="text" v-model.trim="nuovoProdotto.nome" required />
                </div>

                <div>
                    <label for="prezzo">Prezzo (€):</label>
                    <input id="prezzo" type="number" step="0.01" min="0" v-model.number="nuovoProdotto.prezzo_base" required />
                </div>

                <div>
                    <label for="quantita">Quantità disponibile:</label>
                    <input id="quantita" type="number" min="0" v-model.number="nuovoProdotto.quantita_disponibile" required />
                </div>

                <div>
                    <label for="immagine">Immagine (JPG, PNG, WebP - opzionale):</label>
                    <input id="immagine" type="file" accept="image/jpeg,image/png,image/webp" @change="selezionaImmagine" />
                </div>

                <fieldset>
                    <legend>Categorie</legend>
                    <p v-if="!categorieDisponibili.length">Nessuna categoria disponibile.</p>
                    <label v-for="c in categorieDisponibili" :key="c.id" style="margin-right: 1rem;">
                        <input type="checkbox" :value="c.id" v-model="nuovoProdotto.categorie" />
                        {{ c.nome }}
                    </label>
                </fieldset>

                <div style="margin-top: 0.75rem;">
                    <button type="submit">Salva prodotto</button>
                    <button type="button" @click="chiudiFormProdotto">Annulla</button>
                </div>
            </form>
        </section>
    `
};
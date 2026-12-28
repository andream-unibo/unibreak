import { cart } from '../cart.js';
import { formatPrice } from '../utils.js';
import ProductCard from '../components/ProductCard.js';
import QuantitySelector from '../components/QuantitySelector.js';

export default {
    components: {
        ProductCard,
        QuantitySelector
    },

    data() {
        return {
            cart,
            categories: [],
            products: [],
            menus: [],
            searchQuery: '',
            selectedTab: 'all',
            brokenMenuImages: {},
            loading: true,
            error: null
        };
    },

    computed: {
        filteredProducts() {
            const query = this.searchQuery.trim().toLowerCase();

            const list = this.products.filter(p => {
                const matchesCategory =
                    this.selectedTab === 'all' ||
                    String(p.category_id) === String(this.selectedTab);
                const matchesSearch =
                    !query || p.name.toLowerCase().includes(query);
                return matchesCategory && matchesSearch;
            });

            if (this.selectedTab === 'all') {
                const seen = new Set();
                return list.filter(p => {
                    if (seen.has(p.product_id)) return false;
                    seen.add(p.product_id);
                    return true;
                });
            }

            return list;
        },

        filteredMenus() {
            const query = this.searchQuery.trim().toLowerCase();
            if (!query) return this.menus;

            return this.menus.filter(m =>
                m.menu_name.toLowerCase().includes(query) ||
                m.products.some(p => p.product_name.toLowerCase().includes(query))
            );
        }
    },

    methods: {
        formatPrice
    },

    async mounted() {
        try {
            const [catRes, prodRes, menuRes] = await Promise.all([
                fetch('/api/categories'),
                fetch('/api/products'),
                fetch('/api/menus')
            ]);

            const [catData, prodData, menuData] = await Promise.all([
                catRes.json(),
                prodRes.json(),
                menuRes.json()
            ]);

            this.categories = Array.isArray(catData) ? catData : [];
            this.products = Array.isArray(prodData) ? prodData : [];
            this.menus = Array.isArray(menuData) ? menuData : [];
        } catch (err) {
            this.error = 'Errore nel caricamento del menù';
            console.error(err);
        } finally {
            this.loading = false;
        }
    },

    template:  /*html*/ `
        <section>
            <header class="mb-4">
                <h1 class="text-2xl font-bold text-ink">Menù</h1>
                <p class="text-sm text-muted">Scegli cosa ordinare. Non serve un account.</p>
            </header>

            <!-- Barra di ricerca -->
            <div class="mb-4">
                <label for="menu-search" class="sr-only">Cerca prodotti o menù</label>
                <input
                    id="menu-search"
                    v-model="searchQuery"
                    type="search"
                    placeholder="Cerca caffè, panini..."
                    class="w-full px-3.5 py-2 text-sm rounded-lg border border-border bg-surface focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                />
            </div>

            <!-- Filtri -->
            <nav aria-label="Categorie del menù" class="flex flex-wrap gap-2 mb-5">
                <button
                    type="button"
                    @click="selectedTab = 'all'"
                    :aria-pressed="selectedTab === 'all'"
                    :class="[
                        'px-4 py-1.5 rounded-full text-sm border transition',
                        selectedTab === 'all'
                            ? 'bg-primary text-white border-primary font-semibold'
                            : 'bg-white text-ink border-border hover:bg-[#f2ecf8]'
                    ]"
                >
                    Tutti
                </button>

                <button
                    v-for="cat in categories"
                    :key="cat.category_id"
                    type="button"
                    @click="selectedTab = cat.category_id"
                    :aria-pressed="selectedTab === cat.category_id"
                    :class="[
                        'px-4 py-1.5 rounded-full text-sm border transition',
                        selectedTab === cat.category_id
                            ? 'bg-primary text-white border-primary font-semibold'
                            : 'bg-white text-ink border-border hover:bg-[#f2ecf8]'
                    ]"
                >
                    {{ cat.name }}
                </button>

                <button
                    type="button"
                    @click="selectedTab = 'menus'"
                    :aria-pressed="selectedTab === 'menus'"
                    :class="[
                        'px-4 py-1.5 rounded-full text-sm border transition',
                        selectedTab === 'menus'
                            ? 'bg-primary text-white border-primary font-semibold'
                            : 'bg-white text-ink border-border hover:bg-[#f2ecf8]'
                    ]"
                >
                    Menù
                </button>
            </nav>

            <p v-if="loading" class="text-sm text-muted py-3">Caricamento in corso...</p>
            <p v-else-if="error" role="alert" class="text-sm font-semibold text-danger py-3">{{ error }}</p>

            <!-- Griglia MENÙ (Combo) -->
            <div v-else-if="selectedTab === 'menus'" class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <p v-if="filteredMenus.length === 0" class="col-span-full text-sm text-muted">
                    Nessun menù trovato.
                </p>

                <article
                    v-for="menu in filteredMenus"
                    :key="menu.menu_id"
                    class="bg-white border border-border rounded-2xl p-3.5 shadow-sm flex flex-col justify-between"
                >
                    <div>
                        <div class="relative aspect-[4/3] w-full rounded-xl bg-gray-200 overflow-hidden flex items-center justify-center mb-3">
                            <span class="absolute top-2 left-2 z-10 text-[11px] font-bold uppercase px-2 py-0.5 rounded-md bg-primary text-white">
                                Combo
                            </span>
                            <img
                                v-if="menu.image_path && !brokenMenuImages[menu.menu_id]"
                                :src="menu.image_path"
                                :alt="menu.menu_name"
                                @error="brokenMenuImages[menu.menu_id] = true"
                                class="w-full h-full object-cover"
                            />
                            <span v-else class="text-xs font-medium text-gray-400">Immagine</span>
                        </div>

                        <h2 class="font-bold text-sm text-ink">{{ menu.menu_name }}</h2>
                        <p class="text-xs text-muted mt-0.5">
                            {{ menu.products.map(p => p.product_name).join(' + ') }}
                        </p>
                        <p class="text-sm font-bold text-primary mt-1.5">{{ formatPrice(menu.menu_price) }}</p>
                    </div>

                    <QuantitySelector
                        :qty="cart.getMenuQty(menu.menu_id)"
                        :item-name="menu.menu_name"
                        @add="cart.addMenu(menu)"
                        @remove="cart.removeMenu(menu.menu_id)"
                    />
                </article>
            </div>

            <!-- Griglia PRODOTTI -->
            <div v-else class="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                <p v-if="filteredProducts.length === 0" class="col-span-full text-sm text-muted">
                    Nessun prodotto trovato.
                </p>

                <ProductCard
                    v-for="product in filteredProducts"
                    :key="product.product_id"
                    :product="product"
                    :qty="cart.getProductQty(product.product_id)"
                    @add="cart.addProduct(product)"
                    @remove="cart.removeProduct(product.product_id)"
                />
            </div>

            <!-- Riepilogo e bottone Vai al riepilogo -->
            <div v-if="cart.getTotalItems() > 0" class="sticky bottom-3 bg-white/95 backdrop-blur border border-border rounded-xl p-3.5 shadow-md flex flex-col gap-2.5">
                <p class="text-sm font-bold text-ink">
                    {{ cart.getTotalItems() }}
                    {{ cart.getTotalItems() === 1 ? 'prodotto' : 'prodotti' }}
                    · {{ formatPrice(cart.getTotalPrice()) }}
                </p>
                <router-link
                    to="/orders"
                    class="block w-full text-center bg-primary hover:bg-[#462d61] text-white text-sm font-semibold py-3 rounded-xl transition"
                >
                    Vai al riepilogo
                </router-link>
            </div>
        </section>
    `
};
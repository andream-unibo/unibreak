import { cart } from '../cart.js';

export default {
    data() {
        return {
            cart,
            categories: [],
            products: [],
            menus: [],
            searchQuery: '',
            selectedTab: 'all',
            brokenImages: {},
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
                    String(p.id_categoria) === String(this.selectedTab);
                const matchesSearch =
                    !query || p.nome.toLowerCase().includes(query);
                return matchesCategory && matchesSearch;
            });

            if (this.selectedTab === 'all') {
                const seen = new Set();
                return list.filter(p => {
                    if (seen.has(p.id_prodotto)) return false;
                    seen.add(p.id_prodotto);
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
        formatPrice(value) {
            return Number(value).toFixed(2).replace('.', ',') + ' €';
        },
        markImageBroken(id) {
            this.brokenImages[id] = true;
        }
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

    template: `
        <section>
            <header class="mb-4">
                <h1 class="text-2xl font-bold text-[#1c1921]">Menù</h1>
                <p class="text-sm text-[#6e6878]">Scegli cosa ordinare. Non serve un account.</p>
            </header>

            <!-- Barra di ricerca -->
            <div class="mb-4">
                <label for="menu-search" class="sr-only">Cerca prodotti o menù</label>
                <input
                    id="menu-search"
                    v-model="searchQuery"
                    type="search"
                    placeholder="Cerca caffè, panini..."
                    class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] bg-[#f8f7fa] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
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
                            ? 'bg-[#5b3e7a] text-white border-[#5b3e7a] font-semibold'
                            : 'bg-white text-[#1c1921] border-[#e5e0ec] hover:bg-[#f2ecf8]'
                    ]"
                >
                    Tutti
                </button>

                <button
                    v-for="cat in categories"
                    :key="cat.id_categoria"
                    type="button"
                    @click="selectedTab = cat.id_categoria"
                    :aria-pressed="selectedTab === cat.id_categoria"
                    :class="[
                        'px-4 py-1.5 rounded-full text-sm border transition',
                        selectedTab === cat.id_categoria
                            ? 'bg-[#5b3e7a] text-white border-[#5b3e7a] font-semibold'
                            : 'bg-white text-[#1c1921] border-[#e5e0ec] hover:bg-[#f2ecf8]'
                    ]"
                >
                    {{ cat.nome }}
                </button>

                <button
                    type="button"
                    @click="selectedTab = 'menus'"
                    :aria-pressed="selectedTab === 'menus'"
                    :class="[
                        'px-4 py-1.5 rounded-full text-sm border transition',
                        selectedTab === 'menus'
                            ? 'bg-[#5b3e7a] text-white border-[#5b3e7a] font-semibold'
                            : 'bg-white text-[#1c1921] border-[#e5e0ec] hover:bg-[#f2ecf8]'
                    ]"
                >
                    Menù
                </button>
            </nav>

            <p v-if="loading" class="text-sm text-[#6e6878] py-3">Caricamento in corso...</p>
            <p v-else-if="error" role="alert" class="text-sm font-semibold text-[#b84a39] py-3">{{ error }}</p>

            <!-- Griglia MENÙ (Combo) -->
            <div v-else-if="selectedTab === 'menus'" class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <p v-if="filteredMenus.length === 0" class="col-span-full text-sm text-[#6e6878]">
                    Nessun menù trovato.
                </p>

                <article
                    v-for="menu in filteredMenus"
                    :key="menu.id_menu"
                    class="bg-white border border-[#e5e0ec] rounded-2xl p-3.5 shadow-sm flex flex-col justify-between"
                >
                    <div>
                        <div class="relative aspect-[4/3] w-full rounded-xl bg-gray-200 flex items-center justify-center mb-3">
                            <span class="absolute top-2 left-2 text-[11px] font-bold uppercase px-2 py-0.5 rounded-md bg-[#5b3e7a] text-white">
                                Combo
                            </span>
                            <span class="text-xs font-medium text-gray-400">Immagine</span>
                        </div>

                        <h2 class="font-bold text-sm text-[#1c1921]">{{ menu.menu_name }}</h2>
                        <p class="text-xs text-[#6e6878] mt-0.5">
                            {{ menu.products.map(p => p.product_name).join(' + ') }}
                        </p>
                        <p class="text-sm font-bold text-[#5b3e7a] mt-1.5">{{ formatPrice(menu.prezzo_menu) }}</p>
                    </div>

                    <div class="flex items-center justify-between mt-3">
                        <button
                            type="button"
                            :disabled="cart.getMenuQty(menu.id_menu) === 0"
                            @click="cart.removeMenu(menu.id_menu)"
                            :aria-label="'Rimuovi ' + menu.menu_name"
                            class="w-9 h-9 rounded-lg border border-[#e5e0ec] flex items-center justify-center text-lg font-semibold disabled:opacity-35 hover:bg-[#f2ecf8] hover:border-[#5b3e7a] hover:text-[#5b3e7a]"
                        >−</button>
                        <span class="text-sm font-bold">{{ cart.getMenuQty(menu.id_menu) }}</span>
                        <button
                            type="button"
                            @click="cart.addMenu(menu)"
                            :aria-label="'Aggiungi ' + menu.menu_name"
                            class="w-9 h-9 rounded-lg border border-[#e5e0ec] flex items-center justify-center text-lg font-semibold hover:bg-[#f2ecf8] hover:border-[#5b3e7a] hover:text-[#5b3e7a]"
                        >+</button>
                    </div>
                </article>
            </div>

            <!-- Griglia PRODOTTI (2 colonne su mobile, 3 su PC) -->
            <div v-else class="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                <p v-if="filteredProducts.length === 0" class="col-span-full text-sm text-[#6e6878]">
                    Nessun prodotto trovato.
                </p>

                <article
                    v-for="product in filteredProducts"
                    :key="product.id_prodotto"
                    class="bg-white border border-[#e5e0ec] rounded-2xl p-3.5 shadow-sm flex flex-col justify-between"
                >
                    <div>
                        <!-- Spazio grigio per l'immagine con badge sopra -->
                        <div class="relative aspect-[4/3] w-full rounded-xl bg-gray-200 overflow-hidden flex items-center justify-center mb-3">
                            <div class="absolute top-2 left-2 flex gap-1 z-10">
                                <span v-if="Number(product.is_novita) === 1" class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-[#2e7d5b] text-white">
                                    Novità
                                </span>
                                <span v-if="product.discount_percentage > 0" class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-[#b84a39] text-white">
                                    Sconto -{{ product.discount_percentage }}%
                                </span>
                            </div>

                            <img
                                v-if="product.percorso_immagine && !brokenImages[product.id_prodotto]"
                                :src="product.percorso_immagine"
                                :alt="product.nome"
                                @error="markImageBroken(product.id_prodotto)"
                                class="w-full h-full object-cover"
                            />
                            <span v-else class="text-xs font-medium text-gray-400">Immagine</span>
                        </div>

                        <h2 class="font-bold text-sm text-[#1c1921] leading-snug">
                            {{ product.nome }}
                        </h2>

                        <div class="flex items-baseline gap-1.5 mt-1">
                            <span class="text-sm font-bold text-[#5b3e7a]">
                                {{ formatPrice(product.final_price) }}
                            </span>
                            <span v-if="product.discount_percentage > 0" class="text-xs text-[#9b95a6] line-through">
                                {{ formatPrice(product.prezzo_base) }}
                            </span>
                        </div>
                    </div>

                    <!-- Controlli - 0 + -->
                    <div class="flex items-center justify-between mt-3">
                        <button
                            type="button"
                            :disabled="cart.getProductQty(product.id_prodotto) === 0"
                            @click="cart.removeProduct(product.id_prodotto)"
                            :aria-label="'Rimuovi ' + product.nome"
                            class="w-9 h-9 rounded-lg border border-[#e5e0ec] flex items-center justify-center text-lg font-semibold disabled:opacity-35 hover:bg-[#f2ecf8] hover:border-[#5b3e7a] hover:text-[#5b3e7a]"
                        >−</button>
                        <span class="text-sm font-bold">{{ cart.getProductQty(product.id_prodotto) }}</span>
                        <button
                            type="button"
                            @click="cart.addProduct(product)"
                            :aria-label="'Aggiungi ' + product.nome"
                            class="w-9 h-9 rounded-lg border border-[#e5e0ec] flex items-center justify-center text-lg font-semibold hover:bg-[#f2ecf8] hover:border-[#5b3e7a] hover:text-[#5b3e7a]"
                        >+</button>
                    </div>
                </article>
            </div>

            <!-- Riepilogo e bottone Vai al riepilogo (compare appena premi +) -->
            <div v-if="cart.getTotalItems() > 0" class="sticky bottom-3 bg-white/95 backdrop-blur border border-[#e5e0ec] rounded-xl p-3.5 shadow-md flex flex-col gap-2.5">
                <p class="text-sm font-bold text-[#1c1921]">
                    {{ cart.getTotalItems() }}
                    {{ cart.getTotalItems() === 1 ? 'prodotto' : 'prodotti' }}
                    · {{ formatPrice(cart.getTotalPrice()) }}
                </p>
                <router-link
                    to="/orders"
                    class="block w-full text-center bg-[#5b3e7a] hover:bg-[#462d61] text-white text-sm font-semibold py-3 rounded-xl transition"
                >
                    Vai al riepilogo
                </router-link>
            </div>
        </section>
    `
};
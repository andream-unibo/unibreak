const { reactive } = Vue;

export const cart = reactive({
    products: [], // [{ id_prodotto, nome, price, qta }]
    menus: [],    // [{ id_menu, nome, price, qta }]

    addProduct(product) {
        const existing = this.products.find(p => p.id_prodotto === product.id_prodotto);
        if (existing) {
            existing.qta++;
        } else {
            this.products.push({
                id_prodotto: product.id_prodotto,
                nome: product.nome,
                price: Number(product.final_price),
                qta: 1
            });
        }
    },

    removeProduct(productId) {
        const index = this.products.findIndex(p => p.id_prodotto === productId);
        if (index === -1) return;
        if (this.products[index].qta > 1) {
            this.products[index].qta--;
        } else {
            this.products.splice(index, 1);
        }
    },

    getProductQty(productId) {
        const item = this.products.find(p => p.id_prodotto === productId);
        return item ? item.qta : 0;
    },

    addMenu(menu) {
        const existing = this.menus.find(m => m.id_menu === menu.id_menu);
        if (existing) {
            existing.qta++;
        } else {
            this.menus.push({
                id_menu: menu.id_menu,
                nome: menu.menu_name,
                price: Number(menu.prezzo_menu),
                qta: 1
            });
        }
    },

    removeMenu(menuId) {
        const index = this.menus.findIndex(m => m.id_menu === menuId);
        if (index === -1) return;
        if (this.menus[index].qta > 1) {
            this.menus[index].qta--;
        } else {
            this.menus.splice(index, 1);
        }
    },

    getMenuQty(menuId) {
        const item = this.menus.find(m => m.id_menu === menuId);
        return item ? item.qta : 0;
    },

    getTotalItems() {
        const prodQty = this.products.reduce((sum, p) => sum + p.qta, 0);
        const menuQty = this.menus.reduce((sum, m) => sum + m.qta, 0);
        return prodQty + menuQty;
    },

    getTotalPrice() {
        const prodTot = this.products.reduce((sum, p) => sum + p.price * p.qta, 0);
        const menuTot = this.menus.reduce((sum, m) => sum + m.price * m.qta, 0);
        return prodTot + menuTot;
    },

    clear() {
        this.products.splice(0);
        this.menus.splice(0);
    }
});
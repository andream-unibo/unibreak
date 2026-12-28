const { reactive } = Vue;

export const cart = reactive({
    products: [], // [{ product_id, name, price, qty }]
    menus: [],    // [{ menu_id, name, price, qty }]

    addProduct(product) {
        const existing = this.products.find(p => p.product_id === product.product_id);
        if (existing) {
            existing.qty++;
        } else {
            this.products.push({
                product_id: product.product_id,
                name: product.name,
                price: Number(product.final_price),
                qty: 1
            });
        }
    },

    removeProduct(productId) {
        const index = this.products.findIndex(p => p.product_id === productId);
        if (index === -1) return;
        if (this.products[index].qty > 1) {
            this.products[index].qty--;
        } else {
            this.products.splice(index, 1);
        }
    },

    getProductQty(productId) {
        const item = this.products.find(p => p.product_id === productId);
        return item ? item.qty : 0;
    },

    addMenu(menu) {
        const existing = this.menus.find(m => m.menu_id === menu.menu_id);
        if (existing) {
            existing.qty++;
        } else {
            this.menus.push({
                menu_id: menu.menu_id,
                name: menu.menu_name,
                price: Number(menu.menu_price),
                qty: 1
            });
        }
    },

    removeMenu(menuId) {
        const index = this.menus.findIndex(m => m.menu_id === menuId);
        if (index === -1) return;
        if (this.menus[index].qty > 1) {
            this.menus[index].qty--;
        } else {
            this.menus.splice(index, 1);
        }
    },

    getMenuQty(menuId) {
        const item = this.menus.find(m => m.menu_id === menuId);
        return item ? item.qty : 0;
    },

    getTotalItems() {
        return this.totalCount;
    },

    getTotalPrice() {
        return this.totalPrice;
    },

    get totalCount() {
        const prodQty = this.products.reduce((sum, p) => sum + p.qty, 0);
        const menuQty = this.menus.reduce((sum, m) => sum + m.qty, 0);
        return prodQty + menuQty;
    },

    get totalPrice() {
        const prodTot = this.products.reduce((sum, p) => sum + p.price * p.qty, 0);
        const menuTot = this.menus.reduce((sum, m) => sum + m.price * m.qty, 0);
        return prodTot + menuTot;
    },

    clear() {
        this.products.splice(0);
        this.menus.splice(0);
    }
});

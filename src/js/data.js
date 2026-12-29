export async function apiRequest(path, options = {}) {
    const response = await fetch('/api/' + path, { cache: 'no-store', ...options });
    if (response.status === 204) return null;
    const data = await response.json();
    if (!response.ok) {
        const error = new Error(data.error || data.errore || 'HTTP Error: ' + response.status);
        error.status = response.status;
        throw error;
    }
    return data;
}

export function jsonOptions(method, data) {
    return {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    };
}

export function adaptCompleteProducts(rows) {
    return rows.map(r => ({
        id: Number(r.product_id),
        name: r.name,
        price: Number(r.base_price),
        quantity: Number(r.available_quantity),
        newQuantity: 0,
        categories: r.categories ? r.categories.split(',').map(c => c.trim()) : [],
        percentage: r.percentage !== null && r.percentage !== undefined ? Number(r.percentage) : null,
        startDate: r.start_date || null,
        endDate: r.end_date || null,
        image: r.image_path || null
    }));
}

export async function loadCompleteProducts() {
    const data = await apiRequest('manager/products/complete');
    return adaptCompleteProducts(data);
}

export async function updateProductQuantity(id, quantity) {
    const data = await apiRequest(
        `manager/products/${id}/quantity/${quantity}`,
        { method: 'PATCH' }
    );
    changes.value++;
    return data;
}

export async function loadCategories() {
    const data = await apiRequest('categories');
    return data.map(c => ({
        id: Number(c.category_id),
        name: c.name
    }));
}

export async function createProduct(product) {
    const formData = new FormData();
    formData.append('name', product.name);
    formData.append('base_price', product.base_price);
    formData.append('available_quantity', product.available_quantity);

    if (product.image) {
        formData.append('image', product.image);
    }

    product.categories.forEach(catId => {
        formData.append('categories[]', catId);
    });

    const response = await fetch('/api/manager/products', {
        method: 'POST',
        body: formData
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || 'Error creating product');
    }

    changes.value++;
    return data;
}

export async function createDiscount(discount) {
    const data = await apiRequest('manager/products/discounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(discount)
    });
    changes.value++;
    return data;
}

export async function loadCards() {
    return await apiRequest('cards');
}

export async function loadMyCards() {
    return await apiRequest('cards/owned');
}

export async function purchaseCard(cardId) {
    return await apiRequest(`cards/${cardId}/purchase`, { method: 'POST' });
}

export async function useStamp(purchasedCardId) {
    return await apiRequest(`cards/${purchasedCardId}/use`, { method: 'POST' });
}

export async function createEvent() {
    return await apiRequest('events', { method: 'POST' });
}

export async function loadMyEvents() {
    return await apiRequest('events');
}

export async function loadPreparingOrders() {
    return await apiRequest('manager/orders/preparing');
}

export async function loadReadyOrders() {
    return await apiRequest('manager/orders/ready');
}

export async function markOrderReady(orderId) {
    const data = await apiRequest(`manager/orders/${orderId}/ready`, { method: 'PATCH' });
    changes.value++;
    return data;
}

export async function markOrderDelivered(orderId) {
    const data = await apiRequest(`manager/orders/${orderId}/delivered`, { method: 'PATCH' });
    changes.value++;
    return data;
}

export const changes = Vue.ref(0);

const API_URL = '/api/inventory';

const inventoryForm = document.getElementById('inventory-form');
const inventoryList = document.getElementById('inventory-list');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const formTitle = document.getElementById('form-title');
const searchInput = document.getElementById('search-input');
const stockFilter = document.getElementById('stock-filter');
const listSummary = document.getElementById('list-summary');
const themeToggle = document.getElementById('theme-toggle');

const statProducts = document.getElementById('stat-products');
const statUnits = document.getElementById('stat-units');
const statLow = document.getElementById('stat-low');

let inventory = [];
let isEditing = false;

function getStockState(item) {
    if (item.quantity <= 0) return 'out';
    if (item.quantity <= item.reorderLevel) return 'low';
    return 'ok';
}

function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function renderStats(items) {
    const totalProducts = items.length;
    const totalUnits = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const lowStockCount = items.filter(item => getStockState(item) !== 'ok').length;

    statProducts.textContent = totalProducts;
    statUnits.textContent = totalUnits;
    statLow.textContent = lowStockCount;
}

function getFilteredItems() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const stockValue = stockFilter.value;

    return inventory.filter(item => {
        const matchesSearch =
            item.itemName.toLowerCase().includes(searchTerm) ||
            item.supplier.toLowerCase().includes(searchTerm) ||
            item.category.toLowerCase().includes(searchTerm);

        const state = getStockState(item);
        const matchesStock = stockValue === 'all' ? true : state === stockValue;

        return matchesSearch && matchesStock;
    });
}

function renderList(items) {
    inventoryList.innerHTML = '';
    listSummary.textContent = `${items.length} record${items.length === 1 ? '' : 's'}`;

    if (!items.length) {
        inventoryList.innerHTML = `
            <article class="empty-state">
                <h4>No inventory items found</h4>
                <p>Try adjusting your filters or add a new product to get started.</p>
            </article>
        `;
        return;
    }

    items.forEach(item => {
        const state = getStockState(item);
        const card = document.createElement('article');
        card.className = 'inventory-card';

        card.innerHTML = `
            <div class="card-head">
                <div>
                    <h4>${item.itemName}</h4>
                    <p class="meta">${item.category} • ${item.supplier}</p>
                </div>
                <span class="stock-pill ${state}">${capitalize(state)} Stock</span>
            </div>
            <div class="card-metrics">
                <p><strong>Quantity:</strong> ${item.quantity}</p>
                <p><strong>Reorder Level:</strong> ${item.reorderLevel}</p>
            </div>
            <div class="card-actions">
                <button class="secondary-btn" data-action="edit" data-id="${item.id}">Edit</button>
                <button class="danger-btn" data-action="delete" data-id="${item.id}">Delete</button>
            </div>
        `;

        inventoryList.appendChild(card);
    });
}

function renderDashboard() {
    const filtered = getFilteredItems();
    renderStats(inventory);
    renderList(filtered);
}

async function fetchInventory() {
    const response = await fetch(API_URL);
    inventory = await response.json();
    renderDashboard();
}

function getFormData() {
    return {
        itemName: document.getElementById('item-name').value.trim(),
        category: document.getElementById('category').value,
        quantity: Number(document.getElementById('quantity').value),
        reorderLevel: Number(document.getElementById('reorder-level').value),
        supplier: document.getElementById('supplier').value.trim()
    };
}

inventoryForm.addEventListener('submit', async event => {
    event.preventDefault();

    const id = document.getElementById('item-id').value;
    const itemData = getFormData();

    if (isEditing) {
        await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemData)
        });
        resetForm();
    } else {
        await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemData)
        });
        inventoryForm.reset();
    }

    fetchInventory();
});

function startEdit(itemId) {
    const item = inventory.find(entry => entry.id === itemId);
    if (!item) return;

    document.getElementById('item-id').value = item.id;
    document.getElementById('item-name').value = item.itemName;
    document.getElementById('category').value = item.category;
    document.getElementById('quantity').value = item.quantity;
    document.getElementById('reorder-level').value = item.reorderLevel;
    document.getElementById('supplier').value = item.supplier;

    isEditing = true;
    formTitle.textContent = 'Edit Inventory Item';
    submitBtn.textContent = 'Update Item';
    cancelBtn.classList.remove('hidden');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteItem(itemId) {
    const confirmed = window.confirm('Delete this inventory item?');
    if (!confirmed) return;

    await fetch(`${API_URL}/${itemId}`, { method: 'DELETE' });
    fetchInventory();
}

function resetForm() {
    isEditing = false;
    document.getElementById('item-id').value = '';
    inventoryForm.reset();
    formTitle.textContent = 'Add Inventory Item';
    submitBtn.textContent = 'Add Item';
    cancelBtn.classList.add('hidden');
}

inventoryList.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const action = target.dataset.action;
    const id = Number(target.dataset.id);

    if (!action || !id) return;

    if (action === 'edit') startEdit(id);
    if (action === 'delete') deleteItem(id);
});

searchInput.addEventListener('input', renderDashboard);
stockFilter.addEventListener('change', renderDashboard);
cancelBtn.addEventListener('click', resetForm);

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.textContent = theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
}

themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'light' ? 'dark' : 'light';
    localStorage.setItem('inventory-theme', next);
    applyTheme(next);
});

const storedTheme = localStorage.getItem('inventory-theme') || 'light';
applyTheme(storedTheme);
fetchInventory();

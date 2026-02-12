const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Mock Database (In-Memory) - Cafe Inventory
let inventory = [
    {
        id: 1,
        itemName: 'Coffee Beans',
        category: 'Beverage',
        quantity: 24,
        reorderLevel: 10,
        supplier: 'Blue Mountain Traders'
    },
    {
        id: 2,
        itemName: 'Chocolate Syrup',
        category: 'Add-on',
        quantity: 6,
        reorderLevel: 8,
        supplier: 'SweetCraft Supplies'
    }
];

// Helper to generate IDs
const generateId = () => {
    return inventory.length > 0 ? Math.max(...inventory.map(item => item.id)) + 1 : 1;
};

// --- CRUD ROUTES ---

// READ: Get all inventory items
app.get('/api/inventory', (req, res) => {
    res.json(inventory);
});

// CREATE: Add a new inventory item
app.post('/api/inventory', (req, res) => {
    const newItem = {
        id: generateId(),
        itemName: req.body.itemName,
        category: req.body.category,
        quantity: Number(req.body.quantity) || 0,
        reorderLevel: Number(req.body.reorderLevel) || 0,
        supplier: req.body.supplier
    };

    inventory.push(newItem);
    res.status(201).json(newItem);
});

// UPDATE: Edit an existing inventory item
app.put('/api/inventory/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const itemIndex = inventory.findIndex(item => item.id === id);

    if (itemIndex > -1) {
        const updates = { ...req.body };

        if (updates.quantity !== undefined) {
            updates.quantity = Number(updates.quantity);
        }

        if (updates.reorderLevel !== undefined) {
            updates.reorderLevel = Number(updates.reorderLevel);
        }

        inventory[itemIndex] = { ...inventory[itemIndex], ...updates };
        res.json(inventory[itemIndex]);
    } else {
        res.status(404).json({ message: 'Item not found' });
    }
});

// DELETE: Remove an inventory item
app.delete('/api/inventory/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    inventory = inventory.filter(item => item.id !== id);
    res.json({ message: 'Item deleted successfully' });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Cafe inventory server running at http://localhost:${PORT}`);
});

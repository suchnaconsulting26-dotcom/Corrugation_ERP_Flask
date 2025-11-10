// Corrugation ERP Frontend JavaScript
class ERPDashboard {
    constructor() {
        this.currentSection = 'dashboard';
        this.apiBase = 'http://localhost:5000/api';
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadDashboardData();
        this.showSection('dashboard');
    }

    async loadDashboardData() {
        try {
            // Load dashboard summary data
            await this.loadInventory();
            await this.loadPurchases();
            await this.loadSales();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }

    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = e.target.dataset.section;
                this.showSection(section);
            });
        });

        // Dashboard buttons
        document.getElementById('refreshDashboard')?.addEventListener('click', () => {
            window.location.reload();
        });

        // Product management
        document.getElementById('addProductBtn')?.addEventListener('click', () => {
            this.showProductModal();
        });

        document.getElementById('productSearch')?.addEventListener('input', (e) => {
            this.filterProducts(e.target.value);
        });

        // Inventory management
        document.getElementById('addInventoryBtn')?.addEventListener('click', () => {
            this.showInventoryModal();
        });

        // Category filter
        document.getElementById('categoryFilter')?.addEventListener('change', (e) => {
            const searchTerm = document.getElementById('inventorySearch')?.value || '';
            this.filterInventory(e.target.value, searchTerm);
        });

        // Inventory search
        document.getElementById('inventorySearch')?.addEventListener('input', (e) => {
            const category = document.getElementById('categoryFilter')?.value || '';
            this.filterInventory(category, e.target.value);
        });

        // Export inventory
        document.getElementById('exportInventory')?.addEventListener('click', () => {
            this.exportInventory();
        });

        // (Navigation and section switching handled by showSection)
    }

    async loadProducts() {
        try {
            const response = await fetch(`${this.apiBase}/products`);
            const products = await response.json();

            const tbody = document.querySelector('#productsTable tbody');
            tbody.innerHTML = '';

            products.forEach(product => {
                const row = `
                    <tr>
                        <td>${product.sku}</td>
                        <td>${product.name}</td>
                        <td>${product.box_style}</td>
                        <td>${product.dimensions}</td>
                        <td>${product.flute}</td>
                        <td>${product.gsm}</td>
                        <td>${product.color}</td>
                        <td class="text-right">₹${product.unit_price}</td>
                        <td class="text-right">${product.stock}</td>
                        <td><span class="status-badge ${product.status === 'Active' ? 'success' : 'error'}">${product.status}</span></td>
                        <td>
                            <button class="action-btn edit" onclick="window.app.editProduct(${product.id})">Edit</button>
                            <button class="action-btn delete" onclick="window.app.deleteProduct(${product.id})">Delete</button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });

            document.getElementById('productCount').textContent = `${products.length} products`;

        } catch (error) {
            console.error('Error loading products:', error);
        }
    }

    async loadInventory() {
        try {
            const response = await fetch(`${this.apiBase}/inventory`);
            const inventory = await response.json();

            const tbody = document.querySelector('#inventoryTable tbody');
            tbody.innerHTML = '';

            let totalValue = 0;
            let totalItems = 0;
            let lowStock = 0;
            let outOfStock = 0;

            inventory.forEach(item => {
                totalValue += item.total_value;
                totalItems += item.stock;
                if (item.stock <= 50) lowStock++;
                if (item.stock === 0) outOfStock++;

                const status = item.stock > 50 ? 'In Stock' : 'Low Stock';
                const statusClass = item.stock > 50 ? 'success' : 'warning';

                const date = new Date(item.date);
                const formattedDate = date.toLocaleDateString('en-GB'); // DD/MM/YYYY format

                const row = `
                    <tr>
                        <td>${formattedDate}</td>
                        <td>${item.product_type}</td>
                        <td>${item.reel_no}</td>
                        <td class="text-right">${item.size}</td>
                        <td class="text-right">${item.bf}</td>
                        <td class="text-right">${item.gsm}</td>
                        <td class="text-right">${item.weight || 0}</td>
                        <td class="text-right">${item.stock}</td>
                        <td><span class="status-badge ${statusClass}">${status}</span></td>
                        <td>₹${item.total_value.toLocaleString()}</td>
                        <td>
                            <button class="action-btn delete" onclick="window.app.deleteInventory(${item.id})">Delete</button>
                            <button class="action-btn edit" onclick="window.app.editInventoryItem(${item.id})">Edit</button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });

            // Update summary cards
            document.getElementById('totalItems').textContent = totalItems;
            document.getElementById('totalValue').textContent = `₹${totalValue.toLocaleString()}`;
            document.getElementById('lowStockItems').textContent = lowStock;
            document.getElementById('outOfStockItems').textContent = outOfStock;
            document.getElementById('inventoryCount').textContent = `${inventory.length} items`;

            // Update dashboard cards
            const dashboardTotalValue = document.getElementById('dashboardTotalValue');
            if (dashboardTotalValue) dashboardTotalValue.textContent = `₹${totalValue.toLocaleString()}`;

            const dashboardLowStock = document.getElementById('dashboardLowStock');
            if (dashboardLowStock) dashboardLowStock.textContent = lowStock;

        } catch (error) {
            console.error('Error loading inventory:', error);
        }
    }

    async loadPurchases() {
        try {
            const response = await fetch(`${this.apiBase}/purchases`);
            const purchases = await response.json();

            const tbody = document.querySelector('#purchasesTable tbody');
            tbody.innerHTML = '';

            let totalPOs = 0;
            let pendingPOs = 0;
            let monthlyPurchases = 0;

            const currentMonth = new Date().getMonth();
            const currentYear = new Date().getFullYear();

            purchases.forEach(purchase => {
                totalPOs++;
                if (purchase.status === 'Pending') pendingPOs++;

                const purchaseDate = new Date(purchase.date);
                if (purchaseDate.getMonth() === currentMonth && purchaseDate.getFullYear() === currentYear) {
                    monthlyPurchases += purchase.amount;
                }

                const row = `
                    <tr>
                        <td>${purchase.po_number}</td>
                        <td>${purchase.supplier}</td>
                        <td>${new Date(purchase.date).toLocaleDateString()}</td>
                        <td>${purchase.delivery_date ? new Date(purchase.delivery_date).toLocaleDateString() : '-'}</td>
                        <td class="text-right">₹${purchase.amount.toLocaleString()}</td>
                        <td><span class="status-badge ${purchase.status === 'Received' ? 'success' : purchase.status === 'Partial' ? 'warning' : 'info'}">${purchase.status}</span></td>
                        <td>${purchase.items.length} items</td>
                        <td>
                            <button class="action-btn view" onclick="window.app.viewPurchase(${purchase.id})">View</button>
                            <button class="action-btn edit" onclick="window.app.editPurchase(${purchase.id})">Edit</button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });

            // Update summary cards
            document.getElementById('totalPOs').textContent = totalPOs;
            document.getElementById('pendingPOs').textContent = pendingPOs;
            document.getElementById('monthlyPurchases').textContent = `₹${monthlyPurchases.toLocaleString()}`;
            document.getElementById('purchaseCount').textContent = `${purchases.length} orders`;

        } catch (error) {
            console.error('Error loading purchases:', error);
        }
    }

    async loadSales() {
        try {
            const response = await fetch(`${this.apiBase}/sales`);
            const sales = await response.json();

            const tbody = document.querySelector('#salesTable tbody');
            tbody.innerHTML = '';

            let totalSOs = 0;
            let processingSOs = 0;
            let monthlyRevenue = 0;

            const currentMonth = new Date().getMonth();
            const currentYear = new Date().getFullYear();

            sales.forEach(sale => {
                totalSOs++;
                if (sale.status === 'Processing') processingSOs++;

                const saleDate = new Date(sale.date);
                if (saleDate.getMonth() === currentMonth && saleDate.getFullYear() === currentYear) {
                    monthlyRevenue += sale.total;
                }

                const row = `
                    <tr>
                        <td>${sale.so_number}</td>
                        <td>${sale.customer}</td>
                        <td>${new Date(sale.date).toLocaleDateString()}</td>
                        <td>${sale.delivery_date ? new Date(sale.delivery_date).toLocaleDateString() : '-'}</td>
                        <td class="text-right">₹${sale.subtotal.toLocaleString()}</td>
                        <td class="text-right">₹${sale.gst_amount.toLocaleString()}</td>
                        <td class="text-right">₹${sale.total.toLocaleString()}</td>
                        <td><span class="status-badge ${sale.status === 'Delivered' ? 'success' : sale.status === 'Shipped' ? 'info' : 'warning'}">${sale.status}</span></td>
                        <td>
                            <button class="action-btn view" onclick="window.app.viewSale(${sale.id})">View</button>
                            <button class="action-btn edit" onclick="window.app.editSale(${sale.id})">Edit</button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });

            // Update summary cards
            document.getElementById('totalSOs').textContent = totalSOs;
            document.getElementById('processingSOs').textContent = processingSOs;
            document.getElementById('monthlyRevenue').textContent = `₹${monthlyRevenue.toLocaleString()}`;
            document.getElementById('salesCount').textContent = `${sales.length} orders`;

            // Update dashboard cards
            const dashboardMonthlyRevenue = document.getElementById('dashboardMonthlyRevenue');
            if (dashboardMonthlyRevenue) dashboardMonthlyRevenue.textContent = `₹${monthlyRevenue.toLocaleString()}`;

            const dashboardTotalSOs = document.getElementById('dashboardTotalSOs');
            if (dashboardTotalSOs) dashboardTotalSOs.textContent = totalSOs;

        } catch (error) {
            console.error('Error loading sales:', error);
        }
    }

    async loadReportsData() {
        try {
            const response = await fetch(`${this.apiBase}/reports`);
            const data = await response.json();

            // Update sales analytics
            document.getElementById('totalSalesValue').textContent = `₹${data.sales_analytics.total_sales_value.toLocaleString()}`;
            document.getElementById('completedOrders').textContent = data.sales_analytics.completed_orders;
            document.getElementById('avgOrderValue').textContent = `₹${data.sales_analytics.avg_order_value.toLocaleString()}`;
            document.getElementById('topCustomer').textContent = data.sales_analytics.top_customer;

            // Update inventory analysis
            document.getElementById('inventoryValue').textContent = `₹${data.inventory_analysis.inventory_value.toLocaleString()}`;
            document.getElementById('totalProducts').textContent = data.inventory_analysis.total_products;
            document.getElementById('stockTurns').textContent = `${data.inventory_analysis.stock_turns}x`;
            document.getElementById('deadStock').textContent = `₹${data.inventory_analysis.dead_stock.toLocaleString()}`;

            // Update purchase summary
            document.getElementById('totalPurchaseValue').textContent = `₹${data.purchase_summary.total_purchase_value.toLocaleString()}`;
            document.getElementById('totalPurchaseOrders').textContent = data.purchase_summary.total_purchase_orders;
            document.getElementById('topSupplier').textContent = data.purchase_summary.top_supplier;
            document.getElementById('pendingDeliveries').textContent = data.purchase_summary.pending_deliveries;

            // Update profit analysis
            document.getElementById('grossProfit').textContent = `₹${data.profit_analysis.gross_profit.toLocaleString()}`;
            document.getElementById('profitMargin').textContent = `${data.profit_analysis.profit_margin}%`;
            document.getElementById('cogs').textContent = `₹${data.profit_analysis.cogs.toLocaleString()}`;
            document.getElementById('operatingRatio').textContent = `${data.profit_analysis.operating_ratio}%`;

            // Load charts
            this.loadTopProductsChart();
            this.loadTrendsChart();

        } catch (error) {
            console.error('Error loading reports data:', error);
        }
    }

    async loadTopProductsChart() {
        try {
            const ctx = document.getElementById('topProductsChart').getContext('2d');
            new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: ['Product A', 'Product B', 'Product C', 'Product D', 'Product E'],
                    datasets: [{
                        label: 'Sales Volume',
                        data: [120, 90, 80, 70, 60],
                        backgroundColor: '#21a3df'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });
        } catch (error) {
            console.error('Error loading top products chart:', error);
        }
    }

    async loadTrendsChart() {
        try {
            const ctx = document.getElementById('trendsChart').getContext('2d');
            new Chart(ctx, {
                type: 'line',
                data: {
                    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                    datasets: [{
                        label: 'Monthly Sales',
                        data: [12000, 19000, 15000, 25000, 22000, 30000, 28000, 35000, 32000, 38000, 36000, 40000],
                        borderColor: '#21a3df',
                        backgroundColor: 'rgba(33, 163, 223, 0.1)',
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });
        } catch (error) {
            console.error('Error loading trends chart:', error);
        }
    }

    showSection(sectionName) {
        // hide all sections and show the requested one
        document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
        const targetSection = document.getElementById(sectionName);
        if (targetSection) targetSection.classList.add('active');

        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
        const activeLink = document.querySelector(`[data-section="${sectionName}"]`);
        if (activeLink) activeLink.classList.add('active');

        this.currentSection = sectionName;

        // Load data for the section
        switch (sectionName) {
            case 'dashboard':
                this.loadDashboardData();
                break;
            case 'products':
                this.loadProducts();
                break;
            case 'inventory':
                this.loadInventory();
                // Reset category filter and search input to show all categories
                const categoryFilter = document.getElementById('categoryFilter');
                if (categoryFilter) {
                    categoryFilter.value = '';
                }
                const searchInput = document.getElementById('inventorySearch');
                if (searchInput) {
                    searchInput.value = '';
                }
                this.filterInventory('', '');
                break;
            case 'purchases':
                this.loadPurchases();
                break;
            case 'sales':
                this.loadSales();
                break;
            case 'reports':
                this.loadReportsData();
                break;
        }
    }

    // Modal and form handling methods
    showProductModal(product = null) {
        // Implementation for product modal
        console.log('Show product modal', product);
    }

    showInventoryModal(item = null) {
        // Create or get the modal. We use a hidden id input to determine create vs update.
        let modal = document.getElementById('inventoryModal');
        const isEdit = Boolean(item && item.id);

        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'inventoryModal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>${item ? 'Edit' : 'Add'} Inventory Item</h2>
                        <button type="button" class="close">&times;</button>
                    </div>
                    <form id="inventoryForm">
                        <input type="hidden" id="inventory_id" name="id" />
                        <div class="form-group">
                            <label for="date">Date:</label>
                            <input type="date" id="date" name="date" required>
                        </div>
                        <div class="form-group">
                            <label for="product_type">Product Type:</label>
                            <select id="product_type" name="product_type" required>
                                <option value="">Select Type</option>
                                <option value="NATURAL">Natural</option>
                                <option value="GOLDEN">Golden</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="reel_no">Reel Number:</label>
                            <input type="text" id="reel_no" name="reel_no" required>
                        </div>
                        <div class="form-group">
                            <label for="size">Size:</label>
                            <input type="number" id="size" name="size" step="0.01" required>
                        </div>
                        <div class="form-group">
                            <label for="bf">BF:</label>
                            <input type="number" id="bf" name="bf" required>
                        </div>
                        <div class="form-group">
                            <label for="gsm">GSM:</label>
                            <input type="number" id="gsm" name="gsm" required>
                        </div>
                        <div class="form-group">
                            <label for="weight">Weight (g):</label>
                            <input type="number" id="weight" name="weight" step="0.01">
                        </div>
                        <div class="form-group">
                            <label for="stock">Stock:</label>
                            <input type="number" id="stock" name="stock" required>
                        </div>
                        <div class="form-group">
                            <label for="total_value">Total Value:</label>
                            <input type="number" id="total_value" name="total_value" step="0.01" required>
                        </div>
                        <div class="modal-footer">
                            <button type="submit" class="btn btn--primary">${item ? 'Update' : 'Add'} Item</button>
                        </div>
                    </form>
                </div>
            `;
            document.body.appendChild(modal);

            // Add event listeners (only once)
            const closeBtn = modal.querySelector('.close');
            closeBtn.addEventListener('click', () => {
                modal.classList.remove('active');
                modal.style.display = 'none';
            });

            window.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                    modal.style.display = 'none';
                }
            });

            const form = modal.querySelector('#inventoryForm');
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(form);
                const data = Object.fromEntries(formData);

                const id = data.id && data.id !== '' ? data.id : null;
                const url = id ? `${this.apiBase}/inventory/${id}` : `${this.apiBase}/inventory`;
                const method = id ? 'PUT' : 'POST';

                try {
                    const response = await fetch(url, {
                        method,
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(data),
                    });
                    if (!response.ok) throw new Error('Failed to save inventory item');

                    modal.classList.remove('active');
                    modal.style.display = 'none';
                    modal.querySelector('#inventory_id').value = '';

                    // Refresh inventory data
                    this.loadInventory();

                    // If currently on dashboard, update dashboard data live
                    if (this.currentSection === 'dashboard') {
                        this.loadDashboardData();
                    }
                } catch (err) {
                    console.error('Error saving inventory item:', err);
                    alert('Failed to save inventory item. Please try again.');
                }
            });
        }

        // set/reset form values
        const form = modal.querySelector('#inventoryForm');
        const idInput = modal.querySelector('#inventory_id');
        form.reset();

        if (item) {
            idInput.value = item.id || '';
            form.date.value = item.date ? item.date.split('T')[0] : '';
            form.product_type.value = item.product_type || '';
            form.reel_no.value = item.reel_no || '';
            form.size.value = item.size || '';
            form.bf.value = item.bf || '';
            form.gsm.value = item.gsm || '';
            form.weight.value = item.weight || '';
            form.stock.value = item.stock || '';
            form.total_value.value = item.total_value || '';
        } else {
            idInput.value = '';
            form.date.value = new Date().toISOString().split('T')[0];
        }

        modal.classList.add('active');
        modal.style.display = 'flex';
    }

    showPurchaseModal(purchase = null) {
        // Implementation for purchase modal
        console.log('Show purchase modal', purchase);
    }

    showSalesModal(sale = null) {
        // Implementation for sales modal
        console.log('Show sales modal', sale);
    }

    showInvoicePopup() {
        document.getElementById('invoicePopup').classList.add('active');
    }

    hideInvoicePopup() {
        document.getElementById('invoicePopup').classList.remove('active');
    }

    generateInvoice() {
        const formData = new FormData(document.querySelector('.invoice-form'));
        const invoiceData = Object.fromEntries(formData);

        // Here you would send the data to create an invoice
        console.log('Generating invoice:', invoiceData);

        // For now, just show an alert
        alert('Invoice generated successfully!');

        this.hideInvoicePopup();
    }

    // Filter methods
    filterProducts(searchTerm) {
        const rows = document.querySelectorAll('#productsTable tbody tr');
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm.toLowerCase()) ? '' : 'none';
        });
    }

    filterInventory(category, searchTerm = '') {
        const rows = document.querySelectorAll('#inventoryTable tbody tr');
        rows.forEach(row => {
            const productType = row.cells[1]?.textContent.trim().toLowerCase();
            const date = row.cells[0]?.textContent.trim().toLowerCase();
            const reelNo = row.cells[2]?.textContent.trim().toLowerCase();
            const size = row.cells[3]?.textContent.trim().toLowerCase();

            // Check category filter
            const categoryMatch = !category || category === '' || productType === category.toLowerCase();

            // Check search term in date, product type, reel no, or size
            const searchMatch = !searchTerm || searchTerm === '' ||
                date.includes(searchTerm.toLowerCase()) ||
                productType.includes(searchTerm.toLowerCase()) ||
                reelNo.includes(searchTerm.toLowerCase()) ||
                size.includes(searchTerm.toLowerCase());

            // Show row only if both filters match
            row.style.display = (categoryMatch && searchMatch) ? '' : 'none';
        });
    }

    async exportInventory() {
        const categoryFilter = document.getElementById('categoryFilter');
        const category = categoryFilter ? categoryFilter.value : '';

        // Show format selection dialog
        const format = confirm('Click OK for CSV export, Cancel for Excel export') ? 'csv' : 'excel';

        try {
            const params = new URLSearchParams();
            if (category && category !== '') params.append('category', category);
            params.append('format', format);

            const response = await fetch(`${this.apiBase}/inventory/export?${params.toString()}`);
            if (!response.ok) throw new Error('Export failed');

            // Create download link
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = response.headers.get('content-disposition')?.split('filename=')[1] || `inventory.${format}`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            alert('Export completed successfully!');
        } catch (error) {
            console.error('Export error:', error);
            alert('Export failed. Please try again.');
        }
    }

    filterPurchases(searchTerm) {
        const rows = document.querySelectorAll('#purchasesTable tbody tr');
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm.toLowerCase()) ? '' : 'none';
        });
    }

    filterSales(searchTerm) {
        const rows = document.querySelectorAll('#salesTable tbody tr');
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm.toLowerCase()) ? '' : 'none';
        });
    }

    // CRUD operation placeholders
    editProduct(id) { console.log('Edit product:', id); }
    deleteProduct(id) { console.log('Delete product:', id); }

    async editInventoryItem(id) {
        try {
            const response = await fetch(`${this.apiBase}/inventory/${id}`);
            if (!response.ok) throw new Error('Failed to fetch inventory item');
            
            const item = await response.json();
            this.showInventoryModal(item);
        } catch (error) {
            console.error('Error fetching inventory item:', error);
            alert('Failed to load inventory item for editing. Please try again.');
        }
    }


    async deleteInventory(id) {
        if (!confirm('Are you sure you want to delete this inventory item? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}/inventory/${id}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Failed to delete inventory item');

            this.loadInventory(); // Refresh the inventory table

            // If currently on dashboard, update dashboard data live
            if (this.currentSection === 'dashboard') {
                this.loadDashboardData();
            }
        } catch (error) {
            console.error('Error deleting inventory item:', error);
            alert('Failed to delete inventory item. Please try again.');
        }
    }

    viewPurchase(id) { console.log('View purchase:', id); }
    editPurchase(id) { console.log('Edit purchase:', id); }
    viewSale(id) { console.log('View sale:', id); }
    editSale(id) { console.log('Edit sale:', id); }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ERPDashboard();
});

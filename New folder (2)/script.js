// Apply theme immediately from localStorage to prevent flashing on load
(function() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
    }
})();

document.addEventListener('DOMContentLoaded', () => {

    // --- GLOBAL ELEMENTS & SIDEBAR LOGIC ---
    const body = document.body;
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    const closeBtn = document.getElementById('sidebar-close-btn');
    const toggleSidebar = () => body.classList.toggle('sidebar-open');
    if (toggleBtn) toggleBtn.addEventListener('click', toggleSidebar);
    if (closeBtn) closeBtn.addEventListener('click', toggleSidebar);

    // --- STATE MANAGEMENT ---
    let appState = {
        tables: [
            { name: 'T1', status: 'available', order: [], orderStatus: 'ordering', pendingBillItems: [] },
            { name: 'T2', status: 'available', order: [], orderStatus: 'ordering', pendingBillItems: [] },
            { name: 'T3', status: 'available', order: [], orderStatus: 'ordering', pendingBillItems: [] },
            { name: 'T4', status: 'available', order: [], orderStatus: 'ordering', pendingBillItems: [] },
            { name: 'T5', status: 'available', order: [], orderStatus: 'ordering', pendingBillItems: [] }
        ],
        selectedTable: null,
        parcelOrders: [],
        selectedParcelToken: null,
        menu: [
            { id: 1, name: 'Spring Rolls', category: 'Appetizers', price: 250 },
            { id: 2, name: 'Garlic Bread', category: 'Appetizers', price: 180 },
            { id: 3, name: 'Pasta Carbonara', category: 'Main Course', price: 450 },
            { id: 4, name: 'Grilled Chicken', category: 'Main Course', price: 550 },
            { id: 5, name: 'Cheesecake', category: 'Desserts', price: 300 }
        ],
        bills: [],
        kitchenOrders: []
    };

    // --- ROUTER & PAGE LOADING ---
    const mainContent = document.getElementById('main-content');
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => link.addEventListener('click', () => {
        if (body.classList.contains('sidebar-open')) toggleSidebar();
    }));

    const loadPage = async (page) => {
        try {
            const response = await fetch(`pages/${page}.html`);
            if (!response.ok) throw new Error(`Page not found`);
            mainContent.innerHTML = await response.text();
            initializePage(page);
        } catch (error) {
            mainContent.innerHTML = `<div class="content-wrapper"><div class="content-section"><h2>Error</h2><p>Sorry, the page '${page}' could not be loaded.</p></div></div>`;
        }
    };

    const handleRouteChange = () => {
        const page = window.location.hash.substring(1).split('?')[0];
        const defaultPage = localStorage.getItem('defaultPage') || 'home';
        const pageToLoad = page || defaultPage;
        if (!page) {
            window.location.hash = defaultPage;
            return;
        }
        loadPage(pageToLoad);
        navLinks.forEach(link => link.classList.toggle('active', link.dataset.page === pageToLoad));
    };

    window.addEventListener('hashchange', handleRouteChange);
    handleRouteChange();

    // --- PAGE INITIALIZATION HUB ---
    function initializePage(pageName) {
        appState.selectedTable = null;
        appState.selectedParcelToken = null;
        switch (pageName) {
            case 'home': initHomePage(); break;
            case 'tables': initTablesPage(); break;
            case 'parcel': initParcelPage(); break;
            case 'update': initUpdatePage(); break;
            case 'bills': initBillsPage(); break;
            case 'kitchen': initKitchenPage(); break;
            case 'profile': initProfilePage(); break;
            case 'settings': initSettingsPage(); break;
        }
    }

    // --- HOME PAGE LOGIC ---
    function initHomePage() {
        const activeTables = appState.tables.filter(t => t.status === 'booked').length;
        const pendingKOTs = appState.kitchenOrders.filter(k => k.status === 'pending').length;
        const totalSales = appState.bills.reduce((sum, bill) => sum + bill.total, 0);
        const menuItems = appState.menu.length;
        document.getElementById('active-tables-count').textContent = activeTables;
        document.getElementById('pending-kots-count').textContent = pendingKOTs;
        document.getElementById('total-sales-amount').textContent = `₹${totalSales.toFixed(2)}`;
        document.getElementById('menu-items-count').textContent = menuItems;
        const recentBillsContainer = document.getElementById('recent-bills-list');
        recentBillsContainer.innerHTML = '';
        if (appState.bills.length === 0) {
            recentBillsContainer.innerHTML = '<p>No bills generated yet.</p>';
        } else {
            const recentBills = [...appState.bills].reverse().slice(0, 5);
            let billsHtml = '<table class="bills-table"><thead><tr><th>Order ID</th><th>Source</th><th>Total</th></tr></thead><tbody>';
            recentBills.forEach(bill => {
                billsHtml += `<tr><td>${bill.orderId}</td><td>${bill.table}</td><td>₹${bill.total.toFixed(2)}</td></tr>`;
            });
            billsHtml += '</tbody></table>';
            recentBillsContainer.innerHTML = billsHtml;
        }
    }

    // --- PROFILE & SETTINGS ---
    function initProfilePage() {
        document.getElementById('update-password-btn')?.addEventListener('click', () => {
            alert('Password updated successfully! (This is a demo)');
        });
    }
    function initSettingsPage() {
        const themeSelect = document.getElementById('theme');
        const defaultPageSelect = document.getElementById('default-page');
        themeSelect.value = localStorage.getItem('theme') || 'light';
        defaultPageSelect.value = localStorage.getItem('defaultPage') || 'home';
        document.getElementById('save-settings-btn')?.addEventListener('click', () => {
            const selectedTheme = themeSelect.value;
            const selectedDefaultPage = defaultPageSelect.value;
            localStorage.setItem('theme', selectedTheme);
            localStorage.setItem('defaultPage', selectedDefaultPage);
            document.body.className = selectedTheme === 'dark' ? 'dark-mode' : '';
            alert('Settings saved!');
        });
    }

    // --- TABLES PAGE LOGIC ---
    function initTablesPage() {
        document.getElementById("back-to-tables-btn")?.addEventListener("click", () => { appState.selectedTable = null; renderTablesView() });
        document.getElementById("show-menu-btn")?.addEventListener("click", e => {
            const t = document.getElementById("menu-section");
            const n = "none" === t.style.display;
            t.style.display = n ? "grid" : "none";
            e.target.textContent = n ? "Hide Menu" : "Show Menu";
            if (n) {
                const e = appState.tables.find(t => t.name === appState.selectedTable);
                renderMenu(document.getElementById("menu-item-selection"), t => {
                    const existingItem = e.order.find(item => item.id === t.id);
                    if (existingItem) {
                        existingItem.qty++;
                    } else {
                        e.order.push({ ...t, qty: 1 });
                    }
                    e.status = "booked";
                    renderOrderSummary(document.getElementById("current-order-summary"), e, t => {
                        const itemIndex = e.order.findIndex(item => item.id === t);
                        if (itemIndex > -1) {
                            e.order.splice(itemIndex, 1);
                        }
                        if (e.order.length === 0 && e.pendingBillItems.length === 0) e.status = "available";
                        renderOrderSummary(document.getElementById("current-order-summary"), e, null, true)
                    }, true)
                });
                renderOrderSummary(document.getElementById("current-order-summary"), e, t => {
                    const itemIndex = e.order.findIndex(item => item.id === t);
                    if (itemIndex > -1) {
                        e.order.splice(itemIndex, 1);
                    }
                    if (e.order.length === 0 && e.pendingBillItems.length === 0) e.status = "available";
                    renderOrderSummary(document.getElementById("current-order-summary"), e, null, true)
                })
            }
        });
        document.getElementById("send-to-kitchen-btn")?.addEventListener("click", () => {
            const e = appState.tables.find(t => t.name === appState.selectedTable);
            if (e && e.order.length > 0) {
                if (!e.pendingBillItems) e.pendingBillItems = [];
                e.pendingBillItems.push(...e.order);
                appState.kitchenOrders.push({ id: Date.now(), table: e.name, items: [...e.order], timestamp: (new Date).toLocaleTimeString(), status: "pending" });
                e.order = [];
                e.orderStatus = "cooking";
                alert(`Order for ${e.name} sent to the kitchen!`);
                renderOrderSummary(document.getElementById("current-order-summary"), e, null, true);
                updateActionButtonsState(e)
            } else {
                alert("No new items to send.")
            }
        });
        document.getElementById("checkout-btn")?.addEventListener("click", () => {
            const e = appState.tables.find(t => t.name === appState.selectedTable);
            if (e && e.pendingBillItems && e.pendingBillItems.length > 0) {
                showBillModal(e.pendingBillItems, `Checkout for ${e.name}`, true);
            } else {
                alert("No items ready for checkout.")
            }
        });
        document.getElementById("generate-bill-btn")?.addEventListener("click", () => {
            const source = appState.tables.find(t => t.name === appState.selectedTable);
            if (source && source.orderStatus === 'billed') {
                const newBill = {
                    orderId: `ORD-${Date.now().toString().slice(-6)}`, dateTime: new Date().toLocaleString(),
                    table: `Table ${source.name}`,
                    items: [...source.pendingBillItems], total: calculateTotal(source.pendingBillItems)
                };
                appState.bills.push(newBill);
                showBillModal(newBill.items, `Final Bill for ${newBill.table}`, false);
                // Clear the table state after successful bill generation
                source.order = [];
                source.pendingBillItems = [];
                source.status = 'available';
                source.orderStatus = 'ordering';
                updateActionButtonsState(source); // Update buttons after state change
            } else {
                alert("Please check out the items first.");
            }
        });
        renderTablesView()
    }
    function renderTablesView() {
        const e = document.getElementById("tables-page-title"), t = document.getElementById("table-actions-container"), n = document.getElementById("tables-container"), o = document.getElementById("menu-section");
        if (e && t && n) {
            const l = appState.tables.find(t => t.name === appState.selectedTable);
            if (l) {
                e.textContent = `Order for Table ${l.name}`;
                t.style.display = "block";
                n.style.display = "none";
                renderOrderSummary(document.getElementById("current-order-summary"), l);
                updateActionButtonsState(l);
            } else {
                e.textContent = "Manage Tables";
                t.style.display = "none";
                n.style.display = "flex";
                if (o) o.style.display = "none";
                if (document.getElementById("show-menu-btn")) document.getElementById("show-menu-btn").textContent = "Show Menu";
                renderTableButtons()
            }
        }
    }
    function updateActionButtonsState(e) {
        const t = document.getElementById("send-to-kitchen-btn"), n = document.getElementById("checkout-btn"), o = document.getElementById("generate-bill-btn");
        if (e && t && n && o) {
            t.disabled = e.order.length === 0;
            n.disabled = e.orderStatus !== 'ready' || e.pendingBillItems.length === 0;
            o.disabled = e.orderStatus !== 'billed';
        }
    }
    function renderTableButtons() {
        const e = document.getElementById("tables-container");
        if (e) {
            e.innerHTML = "";
            appState.tables.forEach(t => {
                const n = document.createElement("button");
                n.className = "table-btn";
                n.textContent = t.name;
                if ("booked" === t.status) n.classList.add("booked");
                if ("billed" === t.orderStatus) n.classList.add("billed");
                n.addEventListener("click", () => { appState.selectedTable = t.name; renderTablesView() });
                e.appendChild(n)
            })
        }
    }

    // --- PARCEL PAGE LOGIC ---
    function initParcelPage() {
        document.getElementById("new-parcel-order-btn")?.addEventListener("click", () => {
            const e = `P${Math.floor(100 + 900 * Math.random())}`;
            appState.parcelOrders.push({ token: e, order: [], orderStatus: "ordering", pendingBillItems: [] });
            appState.selectedParcelToken = e;
            renderParcelView()
        });
        document.getElementById("back-to-parcels-btn")?.addEventListener("click", () => {
            appState.selectedParcelToken = null;
            renderParcelView()
        });
        renderParcelView()
    }
    function renderParcelView() {
        const e = document.getElementById("parcel-selection"), t = document.getElementById("parcel-order-view"), n = appState.selectedParcelToken;
        if (n) {
            e.style.display = "none";
            t.style.display = "block";
            const o = appState.parcelOrders.find(e => e.token === n);
            document.getElementById("parcel-order-title").textContent = `Order for Token ${n}`;
            const l = t.querySelector("#menu-item-selection"), a = t.querySelector("#current-order-summary");
            renderMenu(l, e => {
                const existingItem = o.order.find(item => item.id === e.id);
                if (existingItem) {
                    existingItem.qty++;
                } else {
                    o.order.push({ ...e, qty: 1 });
                }
                renderOrderSummary(a, o, e => {
                    const itemIndex = o.order.findIndex(item => item.id === e);
                    if (itemIndex > -1) {
                        o.order.splice(itemIndex, 1);
                    }
                    renderOrderSummary(a, o, null, true)
                }, true)
            });
            renderOrderSummary(a, o, e => {
                const itemIndex = o.order.findIndex(item => item.id === e);
                if (itemIndex > -1) {
                    o.order.splice(itemIndex, 1);
                }
                renderOrderSummary(a, o, null, true)
            }, false);
            updateParcelActionButtonsState(o);
            t.querySelector("#send-to-kitchen-btn-parcel").onclick = () => sendParcelToKitchen(o);
            t.querySelector("#checkout-btn-parcel").onclick = () => checkoutParcel(o);
            
            // New logic to handle the Generate Bill button on the parcel page
            document.getElementById("generate-bill-btn-parcel")?.addEventListener("click", () => {
                const source = appState.parcelOrders.find(p => p.token === appState.selectedParcelToken);
                if (source && source.orderStatus === 'billed') {
                    const newBill = {
                        orderId: `ORD-${Date.now().toString().slice(-6)}`, dateTime: new Date().toLocaleString(),
                        table: `Parcel ${source.token}`,
                        items: [...source.pendingBillItems], total: calculateTotal(source.pendingBillItems)
                    };
                    appState.bills.push(newBill);
                    showBillModal(newBill.items, `Final Bill for ${newBill.table}`, false);
                } else {
                    alert("Please check out the items first.");
                }
            });
            
        } else {
            e.style.display = "block";
            t.style.display = "none";
            const n = document.getElementById("ongoing-parcels-list");
            n.innerHTML = "";
            const o = appState.parcelOrders.filter(e => e.orderStatus !== "billed");
            if (o.length > 0) {
                o.forEach(t => {
                    const e = document.createElement("div");
                    e.className = "parcel-list-item";
                    let o = t.orderStatus.charAt(0).toUpperCase() + t.orderStatus.slice(1);
                    e.innerHTML = `<span class="token">${t.token}</span><span class="status status-${t.orderStatus}">${o}</span>`;
                    if (t.orderStatus === 'billed') e.classList.add('billed');
                    e.addEventListener("click", () => { appState.selectedParcelToken = t.token; renderParcelView() });
                    n.appendChild(e)
                })
            } else {
                n.innerHTML = '<p style="text-align: center; color: #888; margin-top: 20px;">No ongoing parcel orders.</p>'
            }
        }
    }
    function updateParcelActionButtonsState(e) {
        const t = document.getElementById("send-to-kitchen-btn-parcel"), n = document.getElementById("checkout-btn-parcel"), o = document.getElementById("generate-bill-btn-parcel");
        if (e && t && n && o) {
            t.disabled = e.order.length === 0;
            n.disabled = e.orderStatus !== 'ready' || e.pendingBillItems.length === 0;
            o.disabled = e.orderStatus !== 'billed';
        }
    }
    function sendParcelToKitchen(e) {
        if (e.order.length > 0) {
            if (!e.pendingBillItems) e.pendingBillItems = [];
            e.pendingBillItems.push(...e.order);
            appState.kitchenOrders.push({ id: Date.now(), table: `Parcel ${e.token}`, items: [...e.order], timestamp: (new Date).toLocaleTimeString(), status: "pending" });
            e.order = [];
            e.orderStatus = "cooking";
            alert(`Parcel order ${e.token} sent to the kitchen!`);
            renderOrderSummary(document.querySelector("#parcel-order-view #current-order-summary"), e, null, true);
            updateParcelActionButtonsState(e)
        } else {
            alert("No new items to send.")
        }
    }
    function checkoutParcel(e) {
        if (e.pendingBillItems.length > 0) {
            showBillModal(e.pendingBillItems, `Checkout for Parcel ${e.token}`, true);
        } else {
            alert("No items ready for checkout.")
        }
    }

    // --- GENERIC & REUSABLE FUNCTIONS ---
    function renderMenu(e, t) {
        if (e) {
            e.innerHTML = "";
            const n = appState.menu.reduce((e, t) => (e[t.category] = e[t.category] || [], e[t.category].push(t), e), {});
            for (const o in n) {
                const l = document.createElement("h4");
                l.className = "menu-category-header";
                l.textContent = o;
                e.appendChild(l);
                n[o].forEach(n => {
                    const o = document.createElement("div");
                    o.className = "menu-item-card";
                    o.innerHTML = `<span class="item-name">${n.name}</span><span class="item-price">₹${n.price.toFixed(2)}</span>`;
                    o.addEventListener("click", () => t(n));
                    e.appendChild(o)
                })
            }
        }
    }
    
    function renderOrderSummary(e, t, n, o = !1) {
        if (e && t) {
            let total = 0;
            let orderItemsHtml = '';
            
            const aggregatedOrder = {};
            t.order.forEach(item => {
                if (aggregatedOrder[item.id]) {
                    aggregatedOrder[item.id].qty += 1;
                } else {
                    aggregatedOrder[item.id] = { ...item, qty: 1, originalItem: item };
                }
            });

            for (const id in aggregatedOrder) {
                const item = aggregatedOrder[id];
                const itemTotal = item.price * item.qty;
                total += itemTotal;
                orderItemsHtml += `
                    <li data-item-id="${item.id}">
                        <div class="item-controls">
                            <span class="item-name">${item.name}</span>
                            <div class="quantity-controls">
                                <button class="btn-qty-minus" data-item-id="${item.id}">-</button>
                                <span class="item-qty">${item.qty}</span>
                                <button class="btn-qty-plus" data-item-id="${item.id}">+</button>
                            </div>
                        </div>
                        <span class="item-price">₹${itemTotal.toFixed(2)}</span>
                    </li>
                `;
            }

            if (!o) {
                e.innerHTML = `
                    <h3>Current Order</h3>
                    <ul id="order-items-list">${orderItemsHtml}</ul>
                    <div class="order-total">
                        <span>Total</span>
                        <span>₹${total.toFixed(2)}</span>
                    </div>
                `;
            } else {
                e.querySelector('#order-items-list').innerHTML = orderItemsHtml;
                e.querySelector('.order-total span:last-child').textContent = `₹${total.toFixed(2)}`;
            }
            
            // Add event listeners for quantity controls
            e.querySelectorAll(".btn-qty-plus").forEach(button => {
                button.addEventListener("click", (event) => {
                    const itemId = parseInt(event.target.dataset.itemId);
                    const originalItem = appState.menu.find(menuItem => menuItem.id === itemId);
                    if (originalItem) {
                        t.order.push(originalItem);
                        renderOrderSummary(e, t, n, true);
                    }
                });
            });

            e.querySelectorAll(".btn-qty-minus").forEach(button => {
                button.addEventListener("click", (event) => {
                    const itemId = parseInt(event.target.dataset.itemId);
                    const itemIndex = t.order.findIndex(item => item.id === itemId);
                    if (itemIndex > -1) {
                        t.order.splice(itemIndex, 1);
                        renderOrderSummary(e, t, n, true);
                    }
                });
            });
            
            // Add event listeners for remove buttons
            e.querySelectorAll(".btn-remove-item").forEach(button => {
                button.addEventListener("click", (event) => {
                    const itemId = parseInt(event.target.dataset.itemId);
                    t.order = t.order.filter(item => item.id !== itemId);
                    renderOrderSummary(e, t, n, true);
                });
            });

            // Call the function to update button states after rendering the order
            if (t.name) {
                const table = appState.tables.find(item => item.name === t.name);
                if (table) updateActionButtonsState(table);
            } else if (t.token) {
                const parcel = appState.parcelOrders.find(item => item.token === t.token);
                if (parcel) updateParcelActionButtonsState(parcel);
            }
        }
    }
    
    function calculateTotal(items) {
        let subtotal = items.reduce((sum, item) => sum + item.price, 0);
        const gst = subtotal * 0.05;
        return subtotal + gst;
    }

    // --- BILL MODAL LOGIC ---
    const billModal = document.getElementById('bill-modal');
    function showBillModal(items, title, isCheckout = false) {
        const billDetailsContainer = document.getElementById('bill-details');
        const modalTitle = document.getElementById('bill-modal-title');
        const confirmBtn = document.getElementById('modal-confirm-bill-btn');
        const closeBtn = document.getElementById('modal-close-footer-btn');
        const printBtn = document.getElementById('modal-print-btn');

        const aggregatedItems = new Map();
        for (const item of items) {
            if (aggregatedItems.has(item.name)) {
                aggregatedItems.get(item.name).qty++;
            } else {
                aggregatedItems.set(item.name, { price: item.price, qty: 1 });
            }
        }

        let subtotal = 0;
        let itemsHtml = '';
        for (const [name, data] of aggregatedItems.entries()) {
            const amount = data.qty * data.price;
            subtotal += amount;
            itemsHtml += `<tr><td>${name}</td><td class="qty">${data.qty}</td><td class="rate">₹${data.price.toFixed(2)}</td><td class="amount">₹${amount.toFixed(2)}</td></tr>`;
        }

        const gst = subtotal * 0.05;
        const grandTotal = subtotal + gst;
        const billSource = appState.selectedTable ? `Table ${appState.selectedTable}` : `Parcel ${appState.selectedParcelToken}`;
        const billId = `ORD-${Date.now().toString().slice(-6)}`;

        billDetailsContainer.innerHTML = `
            <style>
                .receipt {
                    width: 100%;
                    max-width: 400px;
                    margin: 0 auto;
                    padding: 30px;
                    background-color: #fff;
                    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
                    border-radius: 8px;
                    font-family: Arial, sans-serif;
                }
                .receipt-header {
                    text-align: center;
                    margin-bottom: 20px;
                }
                .receipt-header h2 {
                    font-size: 1.8rem;
                    color: #000;
                    margin: 0;
                }
                .receipt-header p {
                    font-size: 0.9rem;
                    color: #555;
                    margin: 2px 0;
                }
                .receipt-info {
                    display: flex;
                    justify-content: space-between;
                    font-size: 0.9rem;
                    margin-bottom: 15px;
                    padding-bottom: 10px;
                    border-bottom: 1px dashed #ccc;
                }
                .receipt-info span strong {
                    font-weight: bold;
                }
                .receipt-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 15px;
                }
                .receipt-table th, .receipt-table td {
                    text-align: left;
                    padding: 8px 0;
                    border-bottom: 1px solid #eee;
                }
                .receipt-table th {
                    font-weight: bold;
                    text-transform: uppercase;
                    font-size: 0.8rem;
                    color: #555;
                }
                .receipt-table .qty, .receipt-table .rate, .receipt-table .amount {
                    text-align: right;
                }
                .receipt-summary {
                    padding-top: 15px;
                }
                .summary-item {
                    display: flex;
                    justify-content: space-between;
                    padding: 5px 0;
                    font-size: 1rem;
                    color: #333;
                }
                .summary-total {
                    font-weight: bold;
                    font-size: 1.2rem;
                    padding-top: 10px;
                    margin-top: 10px;
                    border-top: 2px dashed #333;
                    display: flex;
                    justify-content: space-between;
                }
                .receipt-footer {
                    text-align: center;
                    margin-top: 25px;
                    color: #888;
                    font-style: italic;
                    font-size: 0.9rem;
                }
            </style>
            <div class="receipt">
                <div class="receipt-header">
                    <h2>THE LOCAL DINERS</h2>
                    <p>#2075, 4th Cross, 2nd Block,</p>
                    <p>HRBR Layout, Kalyan Nagar, BANGALORE-560 043</p>
                    <p>PH: 080 41440067</p>
                    <p>TIN: 29081176093</p>
                    <p>CASH/BILL</p>
                </div>
                <div class="receipt-info">
                    <span><strong>Bill No:</strong> ${billId}</span>
                    <span><strong>Source:</strong> ${billSource}</span>
                </div>
                <table class="receipt-table">
                    <thead>
                        <tr>
                            <th>Item</th>
                            <th class="qty">Qty</th>
                            <th class="rate">Rate</th>
                            <th class="amount">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>
                <div class="receipt-summary">
                    <div class="summary-item">
                        <span>Subtotal</span>
                        <span>₹${subtotal.toFixed(2)}</span>
                    </div>
                    <div class="summary-item">
                        <span>GST (5%)</span>
                        <span>₹${gst.toFixed(2)}</span>
                    </div>
                    <div class="summary-total">
                        <span>Grand Total</span>
                        <span>₹${grandTotal.toFixed(2)}</span>
                    </div>
                </div>
                <div class="receipt-footer">
                    <p>Thank you for your visit!</p>
                </div>
            </div>
        `;

        modalTitle.textContent = title;
        if (isCheckout) {
            printBtn.style.display = 'none';
            closeBtn.textContent = 'Cancel';
            confirmBtn.style.display = 'block';
            const newConfirmBtn = confirmBtn.cloneNode(true);
            confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
            newConfirmBtn.addEventListener('click', () => {
                const source = appState.selectedTable ? appState.tables.find(t => t.name === appState.selectedTable) : appState.parcelOrders.find(p => p.token === appState.selectedParcelToken);
                source.orderStatus = 'billed';
                if (source.name) {
                    updateActionButtonsState(source);
                } else if (source.token) {
                    updateParcelActionButtonsState(source);
                }
                alert(`Items confirmed. You can now generate the final bill.`);
                billModal.classList.remove('active');
            });
        } else {
            // This is the final bill receipt
            printBtn.style.display = 'block';
            closeBtn.textContent = 'Close';
            confirmBtn.style.display = 'none';
            
            // Add a temporary listener to the close button to handle the final state reset
            const tempCloseListener = () => {
                const source = appState.selectedTable ? appState.tables.find(t => t.name === appState.selectedTable) : appState.parcelOrders.find(p => p.token === appState.selectedParcelToken);
                if (source) {
                    if (source.name) {
                        source.order = [];
                        source.pendingBillItems = [];
                        source.status = 'available';
                        source.orderStatus = 'ordering';
                    } else if (source.token) {
                        appState.parcelOrders = appState.parcelOrders.filter(p => p.token !== source.token);
                    }
                }
                billModal.classList.remove('active');
                modalCloseFooterBtn.removeEventListener('click', tempCloseListener);
                handleRouteChange(); // Navigate back to the main page
            };
            const modalCloseFooterBtn = document.getElementById('modal-close-footer-btn');
            modalCloseFooterBtn.addEventListener('click', tempCloseListener);
        }
        billModal.classList.add('active');
    }
    
    function closeBillModal() {
        billModal.classList.remove('active');
        if (appState.selectedTable) {
            const table = appState.tables.find(t => t.name === appState.selectedTable);
            if (table && table.orderStatus === 'billed') {
                // Table remains in 'billed' status. It is only reset when the Generate Bill button is clicked.
            } else {
                appState.selectedTable = null;
                renderTablesView();
            }
        } else if (appState.selectedParcelToken) {
            const parcel = appState.parcelOrders.find(p => p.token === appState.selectedParcelToken);
            if (parcel && parcel.orderStatus === 'billed') {
                 // Parcel remains in 'billed' status. It is only removed from the list after Generate Bill.
            } else {
                appState.selectedParcelToken = null;
                renderParcelView();
            }
        }
    }
    document.getElementById('modal-close-btn')?.addEventListener('click', closeBillModal);
    document.getElementById('modal-close-footer-btn')?.addEventListener('click', closeBillModal);
    billModal?.addEventListener('click', (e) => { if (e.target === billModal) closeBillModal(); });
    document.getElementById('modal-print-btn')?.addEventListener('click', () => {
        body.classList.add('printing-bill');
        window.print();
        body.classList.remove('printing-bill');
    });

    // --- KITCHEN PAGE ---
    function initKitchenPage() {
        renderKitchenOrders();
    }
    function renderKitchenOrders() {
        const kotContainer = document.getElementById('kot-display-area');
        if (!kotContainer) return;
        const pendingOrders = appState.kitchenOrders.filter(order => order.status !== 'completed');
        kotContainer.innerHTML = '';
        if (pendingOrders.length === 0) {
            kotContainer.innerHTML = `<p style="font-style: italic; color: #888;">No pending kitchen orders.</p>`;
            return;
        }
        pendingOrders.forEach(order => {
            const ticket = document.createElement('div');
            ticket.className = 'kot-ticket';
            
            // Group items by name to handle multiple quantities
            const aggregatedItems = {};
            order.items.forEach(item => {
                if (aggregatedItems[item.name]) {
                    aggregatedItems[item.name].qty++;
                } else {
                    aggregatedItems[item.name] = { ...item, qty: 1, id: item.id, price: item.price};
                }
            });
            
            const itemsList = Object.values(aggregatedItems).map(item => `
                <li class="kot-item" data-item-id="${item.id}">
                    <label>
                        <input type="checkbox" data-order-id="${order.id}" data-item-id="${item.id}">
                        ${item.name} x${item.qty}
                    </label>
                </li>
            `).join('');

            ticket.innerHTML = `
                <div class="kot-header">
                    <span class="table-name">${order.table}</span>
                    <span class="timestamp">${order.timestamp}</span>
                </div>
                <ul class="kot-items-list">${itemsList}</ul>
                <div class="kot-actions">
                    <button class="btn mark-as-done-btn" data-id="${order.id}" disabled>Mark as Done</button>
                </div>`;
            kotContainer.appendChild(ticket);
        });
        
        kotContainer.querySelectorAll('.kot-ticket').forEach(ticket => {
            const checkboxes = ticket.querySelectorAll('input[type="checkbox"]');
            const markAsDoneBtn = ticket.querySelector('.mark-as-done-btn');

            const checkButtonState = () => {
                const checkedItems = Array.from(checkboxes).filter(cb => cb.checked);
                markAsDoneBtn.disabled = checkedItems.length === 0;
            };

            checkboxes.forEach(checkbox => {
                checkbox.addEventListener('change', checkButtonState);
            });

            markAsDoneBtn.addEventListener('click', () => {
                const orderId = parseInt(markAsDoneBtn.dataset.id, 10);
                const kitchenOrder = appState.kitchenOrders.find(o => o.id === orderId);
                
                if (!kitchenOrder) return;

                const checkedItems = Array.from(checkboxes).filter(cb => cb.checked);
                
                // Get the IDs of the items to be marked as done
                const completedItemIds = checkedItems.map(cb => parseInt(cb.dataset.itemId));

                // Find the parent order source (table or parcel)
                let source = null;
                if (kitchenOrder.table.startsWith('Parcel')) {
                    const token = kitchenOrder.table.split(' ')[1];
                    source = appState.parcelOrders.find(p => p.token === token);
                } else {
                    source = appState.tables.find(t => t.name === kitchenOrder.table);
                }

                if (source) {
                    // Update pendingBillItems by removing the completed items
                    source.pendingBillItems = source.pendingBillItems.filter(item => !completedItemIds.includes(item.id));
                    
                    // Remove completed items from the kitchen order list
                    kitchenOrder.items = kitchenOrder.items.filter(item => !completedItemIds.includes(item.id));
                }

                // If all items are completed, set the order status to ready and remove the kitchen order
                if (kitchenOrder.items.length === 0) {
                    if (source) {
                        source.orderStatus = 'ready';
                        alert(`Order for ${source.name || source.token} is ready for checkout!`);
                    }
                    // Remove the kitchen order ticket
                    appState.kitchenOrders = appState.kitchenOrders.filter(o => o.id !== orderId);
                }
                
                renderKitchenOrders();
                
                // Re-render the main view to update button states
                if (source) {
                    if (source.name) {
                        renderTablesView();
                    } else if (source.token) {
                        renderParcelView();
                    }
                }
            });
            checkButtonState();
        });
    }

    // --- UPDATE PAGE ---
    function initUpdatePage() {
        document.querySelectorAll(".accordion-header").forEach(t => { t.addEventListener("click", () => t.parentElement.classList.toggle("active")) }); const t = document.getElementById("add-table-btn"), e = document.getElementById("new-table-name"), n = document.getElementById("add-menu-item-btn"); t?.addEventListener("click", () => { const t = e.value.trim().toUpperCase(); t && !appState.tables.some(e => e.name === t) ? (appState.tables.push({ name: t, status: "available", order: [], orderStatus: "ordering", pendingBillItems: [] }), e.value = "", renderTableList()) : alert("Invalid or duplicate table name.") }), n?.addEventListener("click", () => { const t = document.getElementById("new-item-name"), e = document.getElementById("new-item-category"), n = document.getElementById("new-item-price"), l = t.value.trim(), a = e.value.trim(), d = parseFloat(n.value); l && a && !isNaN(d) ? (appState.menu.push({ id: Date.now(), name: l, category: a, price: d }), t.value = "", e.value = "", n.value = "", renderMenuList()) : alert("Please fill all menu item fields correctly.") }), renderTableList(), renderMenuList()
    }
    
    // Fixed renderMenuList function
    function renderMenuList() {
        const t = document.getElementById("menu-list");
        if (t) {
            t.innerHTML = "";
            const e = appState.menu.reduce((t, e) => (t[e.category] = t[e.category] || [], t[e.category].push(e), t), {});
            for (const n in e) {
                const o = document.createElement("h4");
                o.textContent = n;
                t.appendChild(o);
                const l = document.createElement("ul");
                l.classList.add("item-list-category");
                e[n].forEach(e => {
                    const n = document.createElement("li");
                    n.innerHTML = `<span>${e.name}</span><div class="item-details"><span>₹${e.price.toFixed(2)}</span><button class="btn-remove" data-id="${e.id}">&times;</button></div>`;
                    l.appendChild(n);
                });
                t.appendChild(l);
            }
            t.querySelectorAll(".btn-remove").forEach(t => {
                t.addEventListener("click", e => {
                    appState.menu = appState.menu.filter(t => t.id !== parseInt(e.currentTarget.dataset.id));
                    renderMenuList();
                });
            });
        }
    }
    
    function renderTableList() { const t = document.getElementById("table-list"); if (t) { t.innerHTML = "", appState.tables.forEach((e, n) => { const o = document.createElement("li"); o.innerHTML = `<span>${e.name}</span><button class="btn-remove" data-index="${n}">&times;</button>`, t.appendChild(o) }), t.querySelectorAll(".btn-remove").forEach(t => { t.addEventListener("click", e => { appState.tables.splice(e.target.dataset.index, 1), renderTableList() }) }) } }
    
    // --- BILLS PAGE ---
    function initBillsPage() {
        const t = document.getElementById("bills-content"); if (t) { let e = '<table class="bills-table"><thead><tr><th>Date/Time</th><th>Order ID</th><th>Source</th><th>Details</th><th>Total (₹)</th></tr></thead><tbody>'; 0 === appState.bills.length ? e += '<tr><td colspan="5" style="text-align:center; padding: 20px;">No bills available.</td></tr>' : appState.bills.forEach(t => { const n = t.items.map(t => `<li>${t.name} - ₹${t.price.toFixed(2)}</li>`).join(""); e += `<tr><td>${t.dateTime}</td><td>${t.orderId}</td><td>${t.table}</td><td><ul style="margin: 0; padding-left: 20px;">${n}</ul></td><td>₹${t.total.toFixed(2)}</td></tr>` }), e += "</tbody></table>", t.innerHTML = e, document.getElementById("download-excel-btn")?.addEventListener("click", () => exportToCsv(appState.bills)), document.getElementById("print-bills-btn")?.addEventListener("click", () => { body.classList.remove("printing-bill"), window.print() }) }
    }
    function exportToCsv(e) {
        if (0 === e.length) return void alert("There is no data to export."); const t = [], n = ["Date/Time", "OrderID", "Source", "Details", "Total"]; t.push(n.join(",")); for (const o of e) t.push([`"${o.dateTime}"`, `"${o.orderId}"`, `"${o.table}"`, `"${o.items.map(e => `${e.name} (Rs.${e.price})`).join("; ")}"`, o.total].join(",")); const o = new Blob([t.join("\n")], { type: "text/csv" }), l = URL.createObjectURL(o), a = document.createElement("a"); const d = new Date, r = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}-bills.csv`; a.setAttribute("href", l), a.setAttribute("download", r), document.body.appendChild(a), a.click(), document.body.removeChild(a)
    }
});
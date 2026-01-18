// --- STATE MANAGEMENT ---
let products = JSON.parse(localStorage.getItem('products')) || [];
let invoiceHistory = JSON.parse(localStorage.getItem('invoiceHistory')) || [];
let currentInvoiceItems = [];
let grandTotalValue = 0;

// --- INITIALIZE ---
window.onload = () => {
    renderProductTable();
    renderHistoryTable();
    updateProductSuggestions();
    document.getElementById('invoiceDate').valueAsDate = new Date();
};

// --- NAVIGATION ---
function showSection(id) {
    document.querySelectorAll('.container').forEach(c => c.classList.add('hidden'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(id).classList.remove('hidden');
    event.target.classList.add('active');
}

// --- TAB 1: PRODUCT DATABASE ---
function saveProductToDB() {
    const name = document.getElementById('dbProdName').value;
    const cases = document.getElementById('dbProdCase').value || 0;
    const price = document.getElementById('dbProdPrice').value;
    const editIdx = document.getElementById('editIndex').value;

    if (!name || !price) return alert("Please enter Name and Price");

    const product = { name, cases, price: parseFloat(price), date: new Date().toLocaleDateString('km-KH') };

    if (editIdx === "") products.push(product);
    else { products[editIdx] = product; document.getElementById('editIndex').value = ""; }

    localStorage.setItem('products', JSON.stringify(products));
    renderProductTable();
    updateProductSuggestions();
    clearDbInputs();
}

function renderProductTable() {
    const tbody = document.getElementById('dbList');
    tbody.innerHTML = products.map((p, i) => `
        <tr>
            <td>${p.date}</td>
            <td>${p.name}</td>
            <td>${p.cases}</td>
            <td>$${p.price.toFixed(2)}</td>
            <td>
                <button onclick="editProduct(${i})" class="btn-view">Edit</button>
                <button onclick="deleteProduct(${i})" class="btn-delete">Delete</button>
            </td>
        </tr>`).join('');
}

function editProduct(i) {
    document.getElementById('dbProdName').value = products[i].name;
    document.getElementById('dbProdCase').value = products[i].cases;
    document.getElementById('dbProdPrice').value = products[i].price;
    document.getElementById('editIndex').value = i;
}

function deleteProduct(i) {
    if (confirm("Delete product?")) { products.splice(i, 1); localStorage.setItem('products', JSON.stringify(products)); renderProductTable(); updateProductSuggestions(); }
}

function clearDbInputs() { 
    document.getElementById('dbProdName').value = ""; 
    document.getElementById('dbProdCase').value = ""; 
    document.getElementById('dbProdPrice').value = ""; 
}

// --- TAB 2: INVOICE GENERATOR ---
function updateProductSuggestions() {
    document.getElementById('productSuggestions').innerHTML = products.map(p => `<option value="${p.name}">`).join('');
}

function autoFillPrice() {
    const val = document.getElementById('prodName').value;
    const p = products.find(prod => prod.name === val);
    if (p) document.getElementById('prodPrice').value = p.price;
}

function addToInvoice() {
    const name = document.getElementById('prodName').value;
    const cases = parseInt(document.getElementById('prodCase').value) || 0;
    const bottles = parseInt(document.getElementById('prodBottle').value) || 0;
    const price = parseFloat(document.getElementById('prodPrice').value) || 0;

    if (!name) return alert("Enter Product Name");
    
    const total = price * (cases + bottles);
    currentInvoiceItems.push({ name, cases, bottles, price, total });
    renderInvoiceItems();
    
    document.getElementById('prodName').value = "";
    document.getElementById('prodCase').value = "";
    document.getElementById('prodBottle').value = "";
    document.getElementById('prodPrice').value = "";
}

function renderInvoiceItems() {
    const tbody = document.getElementById('invoiceItems');
    tbody.innerHTML = "";
    grandTotalValue = 0;
    currentInvoiceItems.forEach((item, i) => {
        grandTotalValue += item.total;
        tbody.innerHTML += `<tr>
            <td>${i + 1}</td>
            <td style="text-align:left">${item.name}</td>
            <td>${item.cases || '-'}</td>
            <td>${item.bottles || '-'}</td>
            <td>$${item.price.toFixed(2)}</td>
            <td>$${item.total.toFixed(2)}</td>
        </tr>`;
    });
    document.getElementById('grandTotal').innerText = "$" + grandTotalValue.toFixed(2);
}

function generatePDF() {
    document.getElementById('displayCustomer').innerText = document.getElementById('customerName').value || "..................";
    document.getElementById('displayDate').innerText = document.getElementById('invoiceDate').value;
    const element = document.getElementById('invoice-element');
    html2pdf().set({ margin: 0, filename: 'Invoice.pdf', html2canvas: { scale: 2 }, jsPDF: { format: 'a4' } }).from(element).save();
}

// --- TAB 3: HISTORY ---
function saveInvoiceRecord() {
    const customer = document.getElementById('customerName').value;
    if (!customer || currentInvoiceItems.length === 0) return alert("Add Customer and Items first!");

    invoiceHistory.push({
        customer,
        date: document.getElementById('invoiceDate').value,
        items: [...currentInvoiceItems],
        total: grandTotalValue
    });

    localStorage.setItem('invoiceHistory', JSON.stringify(invoiceHistory));
    renderHistoryTable();
    alert("Saved to History!");
}

function renderHistoryTable() {
    const tbody = document.getElementById('historyList');
    tbody.innerHTML = invoiceHistory.slice().reverse().map((h, i) => {
        const idx = invoiceHistory.length - 1 - i;
        return `<tr>
            <td>${h.date}</td>
            <td>${h.customer}</td>
            <td>$${h.total.toFixed(2)}</td>
            <td>
                <button onclick="viewHistory(${idx})" class="btn-view">View Items</button>
                <button onclick="deleteHistory(${idx})" class="btn-delete">Del</button>
            </td>
        </tr>`;
    }).join('');
}

function viewHistory(idx) {
    const h = invoiceHistory[idx];
    document.getElementById('modalTitle').innerText = `Invoice: ${h.customer}`;
    let html = `<table class="db-table"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>`;
    h.items.forEach(item => {
        html += `<tr><td>${item.name}</td><td>${item.cases}c / ${item.bottles}b</td><td>$${item.price}</td><td>$${item.total}</td></tr>`;
    });
    html += `</tbody></table><h3>Total: $${h.total.toFixed(2)}</h3>`;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('historyModal').style.display = "block";
}

function deleteHistory(i) { if (confirm("Delete record?")) { invoiceHistory.splice(i, 1); localStorage.setItem('invoiceHistory', JSON.stringify(invoiceHistory)); renderHistoryTable(); } }
function closeModal() { document.getElementById('historyModal').style.display = "none"; }
function clearCurrentInvoice() { currentInvoiceItems = []; renderInvoiceItems(); }
/**
 * Sri Amman Tiffin Centre — Restaurant POS
 * HTML / CSS / JS only — data persisted in localStorage
 */

const MENU_KEY = 'restaurant_menu';
const SALES_KEY = 'restaurant_sales';

const DEFAULT_MENU = [
  {
    id: 'idly',
    name: 'Idly',
    price: 30,
    category: 'Tiffin',
    imageUrl: 'https://images.unsplash.com/photo-1589302167524-97c4b5c4c0c0?w=400&h=300&fit=crop',
  },
  {
    id: 'venpongal',
    name: 'Ven Pongal',
    price: 40,
    category: 'Tiffin',
    imageUrl: 'https://images.unsplash.com/photo-1606491956688-07e8d4f87139?w=400&h=300&fit=crop',
  },
  {
    id: 'vada',
    name: 'Vada',
    price: 25,
    category: 'Snack',
    imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&h=300&fit=crop',
  },
  {
    id: 'dosa',
    name: 'Dosa',
    price: 50,
    category: 'Tiffin',
    imageUrl: 'https://images.unsplash.com/photo-1668236541034-3bfc9becaed2?w=400&h=300&fit=crop',
  },
  {
    id: 'tea',
    name: 'Tea',
    price: 15,
    category: 'Beverage',
    imageUrl: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=400&h=300&fit=crop',
  },
  {
    id: 'coffee',
    name: 'Coffee',
    price: 25,
    category: 'Beverage',
    imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&h=300&fit=crop',
  },
];

let menu = [];
let sales = [];
let cart = [];
let qrInstance = null;

// ===== DOM refs =====
const menuGrid = document.getElementById('menuGrid');
const cartItems = document.getElementById('cartItems');
const cartCount = document.getElementById('cartCount');
const cartBadge = document.getElementById('cartBadge');
const subtotalEl = document.getElementById('subtotal');
const grandTotalEl = document.getElementById('grandTotal');
const manageTableBody = document.getElementById('manageTableBody');
const salesTableBody = document.getElementById('salesTableBody');
const salesEmpty = document.getElementById('salesEmpty');
const monthSelect = document.getElementById('monthSelect');
const statRevenue = document.getElementById('statRevenue');
const statOrders = document.getElementById('statOrders');
const statItems = document.getElementById('statItems');
const payModal = document.getElementById('payModal');
const menuModal = document.getElementById('menuModal');
const qrCodeEl = document.getElementById('qrCode');
const payAmountEl = document.getElementById('payAmount');
const printReceipt = document.getElementById('printReceipt');
const receiptDate = document.getElementById('receiptDate');
const receiptItems = document.getElementById('receiptItems');
const receiptTotal = document.getElementById('receiptTotal');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');

// ===== Storage =====

function loadMenu() {
  const stored = localStorage.getItem(MENU_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [...DEFAULT_MENU];
    }
  }
  return null;
}

function saveMenu() {
  localStorage.setItem(MENU_KEY, JSON.stringify(menu));
}

function loadSales() {
  const stored = localStorage.getItem(SALES_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
  return [];
}

function saveSales() {
  localStorage.setItem(SALES_KEY, JSON.stringify(sales));
}

function initStorage() {
  const loaded = loadMenu();
  if (!loaded || loaded.length === 0) {
    menu = [...DEFAULT_MENU];
    saveMenu();
  } else {
    menu = loaded;
  }
  sales = loadSales();
}

// ===== Helpers =====

function formatCurrency(amount) {
  return `₹${amount}`;
}

function generateId() {
  return 'item_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}

function generateOrderId() {
  return 'ORD-' + Date.now().toString(36).toUpperCase();
}

let toastTimer = null;

function showToast(message) {
  toastMessage.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 2500);
}

function getCartItemCount() {
  return cart.reduce((sum, line) => sum + line.qty, 0);
}

function getCartTotal() {
  return cart.reduce((sum, line) => sum + line.price * line.qty, 0);
}

function findMenuItem(id) {
  return menu.find((item) => item.id === id);
}

// ===== Navigation =====

function switchSection(sectionId) {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.section === sectionId);
  });
  document.querySelectorAll('.section').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `section-${sectionId}`);
  });
  if (sectionId === 'sales') renderSalesReport();
  if (sectionId === 'manage') renderManageMenu();
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchSection(btn.dataset.section));
});

// ===== Menu rendering =====

function renderMenu() {
  menuGrid.innerHTML = menu
    .map(
      (item) => `
    <article class="menu-card" data-id="${item.id}" role="button" tabindex="0" aria-label="Add ${item.name} to cart">
      <img class="menu-card-img" src="${item.imageUrl}" alt="${item.name}" loading="lazy"
        onerror="this.src='https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop'">
      <div class="menu-card-body">
        <div class="menu-card-name">${item.name}</div>
        <div class="menu-card-category">${item.category}</div>
        <div class="menu-card-footer">
          <span class="menu-card-price">${formatCurrency(item.price)}</span>
          <span class="menu-card-add">+ Add</span>
        </div>
      </div>
    </article>
  `
    )
    .join('');

  menuGrid.querySelectorAll('.menu-card').forEach((card) => {
    card.addEventListener('click', () => addToCart(card.dataset.id));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        addToCart(card.dataset.id);
      }
    });
  });
}

// ===== Cart =====

function addToCart(itemId) {
  const item = findMenuItem(itemId);
  if (!item) return;

  const existing = cart.find((line) => line.id === itemId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: item.id,
      name: item.name,
      price: item.price,
      qty: 1,
    });
  }

  renderCart();
  showToast(`${item.name} added to cart`);
}

function updateQty(itemId, delta) {
  const line = cart.find((l) => l.id === itemId);
  if (!line) return;

  line.qty += delta;
  if (line.qty <= 0) {
    cart = cart.filter((l) => l.id !== itemId);
  }

  renderCart();
}

function clearCart() {
  if (cart.length === 0) {
    showToast('Cart is already empty');
    return;
  }
  cart = [];
  renderCart();
  showToast('Cart cleared');
}

function renderCart() {
  const count = getCartItemCount();
  const total = getCartTotal();

  cartCount.textContent = `${count} item${count !== 1 ? 's' : ''}`;
  cartBadge.textContent = `${count} item${count !== 1 ? 's' : ''}`;
  subtotalEl.textContent = formatCurrency(total);
  grandTotalEl.textContent = formatCurrency(total);

  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="cart-empty">Cart is empty. Tap a menu item to start.</p>';
    return;
  }

  cartItems.innerHTML = cart
    .map(
      (line) => `
    <div class="cart-line" data-id="${line.id}">
      <div class="cart-line-info">
        <div class="cart-line-name">${line.name}</div>
        <div class="cart-line-price">${formatCurrency(line.price)} each</div>
      </div>
      <div class="cart-line-qty">
        <button class="qty-btn qty-minus" type="button" aria-label="Decrease quantity">−</button>
        <span class="qty-value">${line.qty}</span>
        <button class="qty-btn qty-plus" type="button" aria-label="Increase quantity">+</button>
      </div>
      <span class="cart-line-total">${formatCurrency(line.price * line.qty)}</span>
    </div>
  `
    )
    .join('');

  cartItems.querySelectorAll('.cart-line').forEach((row) => {
    const id = row.dataset.id;
    row.querySelector('.qty-minus').addEventListener('click', () => updateQty(id, -1));
    row.querySelector('.qty-plus').addEventListener('click', () => updateQty(id, 1));
  });
}

document.getElementById('clearCartBtn').addEventListener('click', clearCart);

// ===== Print bill =====

function buildReceiptHtml() {
  const now = new Date();
  receiptDate.textContent = now.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  receiptItems.innerHTML = cart
    .map(
      (line) => `
    <div class="receipt-line">
      <span>${line.name} x${line.qty}</span>
      <span>${formatCurrency(line.price * line.qty)}</span>
    </div>
  `
    )
    .join('');

  receiptTotal.textContent = formatCurrency(getCartTotal());
}

function printBill() {
  if (cart.length === 0) {
    showToast('Add items to cart before printing');
    return;
  }
  buildReceiptHtml();
  window.print();
}

document.getElementById('printBillBtn').addEventListener('click', printBill);

// ===== Pay Now (demo QR) =====

function openPayModal() {
  if (cart.length === 0) {
    showToast('Add items to cart before paying');
    return;
  }

  const total = getCartTotal();
  payAmountEl.textContent = formatCurrency(total);

  qrCodeEl.innerHTML = '';
  const orderRef = generateOrderId();
  const qrText = `DEMO PAYMENT | ${orderRef} | Total: ${formatCurrency(total)} | ${new Date().toISOString()}`;

  if (typeof QRCode !== 'undefined') {
    qrInstance = new QRCode(qrCodeEl, {
      text: qrText,
      width: 180,
      height: 180,
      colorDark: '#2c1810',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M,
    });
  } else {
    qrCodeEl.innerHTML = '<p>QR library loading… refresh and try again.</p>';
  }

  payModal.dataset.orderRef = orderRef;
  payModal.classList.remove('hidden');
}

function closePayModal() {
  payModal.classList.add('hidden');
  qrCodeEl.innerHTML = '';
  qrInstance = null;
}

function completeOrder() {
  const total = getCartTotal();
  const itemCount = getCartItemCount();

  const order = {
    id: payModal.dataset.orderRef || generateOrderId(),
    dateISO: new Date().toISOString(),
    items: cart.map((line) => ({
      name: line.name,
      qty: line.qty,
      price: line.price,
    })),
    total,
    itemCount,
  };

  sales.push(order);
  saveSales();

  cart = [];
  renderCart();
  closePayModal();
  showToast(`Payment complete! Order ${order.id} recorded.`);
}

document.getElementById('payNowBtn').addEventListener('click', openPayModal);
document.getElementById('closePayModal').addEventListener('click', closePayModal);
document.getElementById('cancelPayBtn').addEventListener('click', closePayModal);
document.getElementById('confirmPayBtn').addEventListener('click', completeOrder);

payModal.addEventListener('click', (e) => {
  if (e.target === payModal) closePayModal();
});

// ===== Manage Menu CRUD =====

function renderManageMenu() {
  manageTableBody.innerHTML = menu
    .map(
      (item) => `
    <tr data-id="${item.id}">
      <td><img class="manage-thumb" src="${item.imageUrl}" alt="${item.name}"
        onerror="this.src='https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=100&h=100&fit=crop'"></td>
      <td>${item.name}</td>
      <td>${item.category}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>
        <div class="manage-actions">
          <button class="btn btn-edit edit-btn" type="button">Edit</button>
          <button class="btn btn-danger delete-btn" type="button">Delete</button>
        </div>
      </td>
    </tr>
  `
    )
    .join('');

  manageTableBody.querySelectorAll('.edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('tr').dataset.id;
      openMenuModal(id);
    });
  });

  manageTableBody.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('tr').dataset.id;
      deleteMenuItem(id);
    });
  });
}

function openMenuModal(editId = null) {
  const isEdit = !!editId;
  document.getElementById('menuModalTitle').textContent = isEdit ? 'Edit Menu Item' : 'Add Menu Item';
  document.getElementById('menuItemId').value = editId || '';

  if (isEdit) {
    const item = findMenuItem(editId);
    if (!item) return;
    document.getElementById('itemName').value = item.name;
    document.getElementById('itemPrice').value = item.price;
    document.getElementById('itemCategory').value = item.category;
    document.getElementById('itemImage').value = item.imageUrl;
    updateImagePreview(item.imageUrl);
  } else {
    document.getElementById('itemName').value = '';
    document.getElementById('itemPrice').value = '';
    document.getElementById('itemCategory').value = 'Tiffin';
    document.getElementById('itemImage').value = '';
    updateImagePreview('');
  }

  menuModal.classList.remove('hidden');
}

function closeMenuModal() {
  menuModal.classList.add('hidden');
}

function updateImagePreview(url) {
  const img = document.getElementById('previewImg');
  const placeholder = document.getElementById('previewPlaceholder');

  if (url && url.trim()) {
    img.src = url;
    img.hidden = false;
    placeholder.hidden = true;
  } else {
    img.hidden = true;
    img.src = '';
    placeholder.hidden = false;
  }
}

function saveMenuItem() {
  const editId = document.getElementById('menuItemId').value;
  const name = document.getElementById('itemName').value.trim();
  const price = parseInt(document.getElementById('itemPrice').value, 10);
  const category = document.getElementById('itemCategory').value;
  const imageUrl = document.getElementById('itemImage').value.trim();

  if (!name || !price || price < 1 || !imageUrl) {
    showToast('Please fill all fields correctly');
    return;
  }

  if (editId) {
    const item = findMenuItem(editId);
    if (item) {
      item.name = name;
      item.price = price;
      item.category = category;
      item.imageUrl = imageUrl;

      const cartLine = cart.find((l) => l.id === editId);
      if (cartLine) {
        cartLine.name = name;
        cartLine.price = price;
      }
    }
    showToast(`${name} updated`);
  } else {
    const newItem = {
      id: generateId(),
      name,
      price,
      category,
      imageUrl,
    };
    menu.push(newItem);
    showToast(`${name} added to menu`);
  }

  saveMenu();
  renderMenu();
  renderManageMenu();
  renderCart();
  closeMenuModal();
}

function deleteMenuItem(id) {
  const item = findMenuItem(id);
  if (!item) return;

  if (!confirm(`Delete "${item.name}" from the menu?`)) return;

  menu = menu.filter((m) => m.id !== id);
  cart = cart.filter((l) => l.id !== id);

  saveMenu();
  renderMenu();
  renderManageMenu();
  renderCart();
  showToast(`${item.name} removed from menu`);
}

document.getElementById('addMenuBtn').addEventListener('click', () => openMenuModal());
document.getElementById('closeMenuModal').addEventListener('click', closeMenuModal);
document.getElementById('cancelMenuBtn').addEventListener('click', closeMenuModal);
document.getElementById('saveMenuBtn').addEventListener('click', saveMenuItem);
document.getElementById('itemImage').addEventListener('input', (e) => updateImagePreview(e.target.value));

menuModal.addEventListener('click', (e) => {
  if (e.target === menuModal) closeMenuModal();
});

// ===== Sales Report =====

function getMonthKey(dateISO) {
  const d = new Date(dateISO);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey) {
  const [year, month] = monthKey.split('-');
  const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1);
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function populateMonthSelect() {
  const months = [...new Set(sales.map((o) => getMonthKey(o.dateISO)))].sort().reverse();

  const currentMonth = getMonthKey(new Date().toISOString());
  if (!months.includes(currentMonth)) {
    months.unshift(currentMonth);
  }

  if (months.length === 0) {
    months.push(currentMonth);
  }

  monthSelect.innerHTML = months
    .map((m) => `<option value="${m}">${formatMonthLabel(m)}</option>`)
    .join('');
}

function getFilteredSales(monthKey) {
  return sales.filter((o) => getMonthKey(o.dateISO) === monthKey);
}

function renderSalesReport() {
  populateMonthSelect();
  const monthKey = monthSelect.value;
  const filtered = getFilteredSales(monthKey);

  const revenue = filtered.reduce((sum, o) => sum + o.total, 0);
  const orderCount = filtered.length;
  const itemsSold = filtered.reduce((sum, o) => sum + o.itemCount, 0);

  statRevenue.textContent = formatCurrency(revenue);
  statOrders.textContent = orderCount;
  statItems.textContent = itemsSold;

  if (filtered.length === 0) {
    salesTableBody.innerHTML = '';
    salesEmpty.classList.remove('hidden');
    return;
  }

  salesEmpty.classList.add('hidden');
  salesTableBody.innerHTML = [...filtered]
    .reverse()
    .map((order) => {
      const date = new Date(order.dateISO).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      const itemsSummary = order.items.map((i) => `${i.name} x${i.qty}`).join(', ');
      return `
      <tr>
        <td>${date}</td>
        <td>${order.id}</td>
        <td>${itemsSummary}</td>
        <td>${formatCurrency(order.total)}</td>
      </tr>
    `;
    })
    .join('');
}

function exportCsv() {
  const monthKey = monthSelect.value;
  const filtered = getFilteredSales(monthKey);

  if (filtered.length === 0) {
    showToast('No sales to export for this month');
    return;
  }

  const rows = [
    ['Date', 'Order ID', 'Items', 'Total'],
    ...filtered.map((order) => {
      const date = new Date(order.dateISO).toLocaleString('en-IN');
      const itemsSummary = order.items.map((i) => `${i.name} x${i.qty}`).join('; ');
      return [date, order.id, itemsSummary, order.total];
    }),
  ];

  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sales-${monthKey}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV exported');
}

monthSelect.addEventListener('change', renderSalesReport);
document.getElementById('exportCsvBtn').addEventListener('click', exportCsv);

// ===== Init =====

function init() {
  initStorage();
  renderMenu();
  renderCart();
  renderManageMenu();
}

init();

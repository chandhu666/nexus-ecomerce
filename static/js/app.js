/* ==========================================================================
   NEXUS SPA MAIN CONTROLLER & STATE STORE
   ========================================================================== */

import { ApiClient } from './api.js';
import { renderAnalyticsCharts } from './charts.js';

// Application State
const state = {
  products: [],
  categories: [],
  cart: JSON.parse(localStorage.getItem('nexus_cart')) || [],
  activeCategory: 'All',
  searchQuery: '',
  sortBy: 'featured',
  appliedCoupon: null,
  activeView: 'storefront',
  analytics: null,
  orders: []
};

// DOM Elements
const elements = {
  productGrid: document.getElementById('productGrid'),
  categoryPills: document.getElementById('categoryPills'),
  searchInput: document.getElementById('searchInput'),
  sortSelect: document.getElementById('sortSelect'),
  cartCountBadge: document.getElementById('cartCountBadge'),
  cartDrawer: document.getElementById('cartDrawerOverlay'),
  cartItemsContainer: document.getElementById('cartItemsContainer'),
  cartSubtotal: document.getElementById('cartSubtotal'),
  cartDiscount: document.getElementById('cartDiscount'),
  cartTotal: document.getElementById('cartTotal'),
  couponInput: document.getElementById('couponInput'),
  applyCouponBtn: document.getElementById('applyCouponBtn'),
  checkoutBtn: document.getElementById('checkoutBtn'),
  
  // Modals
  checkoutModal: document.getElementById('checkoutModalOverlay'),
  invoiceModal: document.getElementById('invoiceModalOverlay'),
  addProductModal: document.getElementById('addProductModalOverlay'),
  productDetailModal: document.getElementById('productDetailModalOverlay'),
  
  // Forms
  checkoutForm: document.getElementById('checkoutForm'),
  addProductForm: document.getElementById('addProductForm'),
  
  // Views
  viewStorefront: document.getElementById('viewStorefront'),
  viewOrders: document.getElementById('viewOrders'),
  viewAdmin: document.getElementById('viewAdmin'),
  viewAnalytics: document.getElementById('viewAnalytics'),
  viewDocs: document.getElementById('viewDocs'),
  
  // Containers
  ordersTableBody: document.getElementById('ordersTableBody'),
  adminTableBody: document.getElementById('adminTableBody'),
  toastContainer: document.getElementById('toastContainer')
};

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
  setupNavigation();
  setupEventListeners();
  updateCartBadge();
  await loadCategories();
  await loadProducts();
});

// Navigation Controller
function setupNavigation() {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', async (e) => {
      e.preventDefault();
      const targetView = link.getAttribute('data-view');
      switchView(targetView);
    });
  });
}

async function switchView(viewName) {
  state.activeView = viewName;
  
  // Update nav links active state
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.getAttribute('data-view') === viewName) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Hide all views
  ['viewStorefront', 'viewOrders', 'viewAdmin', 'viewAnalytics', 'viewDocs'].forEach(v => {
    if (elements[v]) elements[v].classList.remove('active');
  });

  // Show target view & load required data
  if (viewName === 'storefront') {
    elements.viewStorefront.classList.add('active');
  } else if (viewName === 'orders') {
    elements.viewOrders.classList.add('active');
    await loadOrdersView();
  } else if (viewName === 'admin') {
    elements.viewAdmin.classList.add('active');
    await loadAdminView();
  } else if (viewName === 'analytics') {
    elements.viewAnalytics.classList.add('active');
    await loadAnalyticsView();
  } else if (viewName === 'docs') {
    elements.viewDocs.classList.add('active');
  }
}

// Data Fetching & Rendering

async function loadCategories() {
  try {
    const res = await ApiClient.getCategories();
    if (res.success) {
      state.categories = res.data;
      renderCategoryPills();
    }
  } catch (err) {
    showToast('Failed to load categories', 'error');
  }
}

function renderCategoryPills() {
  if (!elements.categoryPills) return;
  
  let html = `<button class="pill-btn ${state.activeCategory === 'All' ? 'active' : ''}" data-cat="All">All Items</button>`;
  state.categories.forEach(cat => {
    html += `<button class="pill-btn ${state.activeCategory === cat.name ? 'active' : ''}" data-cat="${cat.name}">${cat.name} (${cat.count})</button>`;
  });
  
  elements.categoryPills.innerHTML = html;
  
  elements.categoryPills.querySelectorAll('.pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.getAttribute('data-cat');
      renderCategoryPills();
      loadProducts();
    });
  });
}

async function loadProducts() {
  try {
    const params = {
      category: state.activeCategory,
      q: state.searchQuery,
      sort_by: state.sortBy
    };
    
    const res = await ApiClient.getProducts(params);
    if (res.success) {
      state.products = res.data;
      renderProducts();
    }
  } catch (err) {
    showToast('Error loading products', 'error');
  }
}

function renderProducts() {
  if (!elements.productGrid) return;
  
  if (state.products.length === 0) {
    elements.productGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem;" class="glass-panel">
        <i class="fas fa-search" style="font-size: 2.5rem; color: var(--text-dim); margin-bottom: 1rem;"></i>
        <h3 style="margin-bottom: 0.5rem;">No products found</h3>
        <p style="color: var(--text-muted);">Try adjusting your search criteria or category filter.</p>
      </div>
    `;
    return;
  }

  let html = '';
  state.products.forEach(p => {
    const badgeHtml = p.badge ? `<span class="card-badge">${p.badge}</span>` : '';
    const origPriceHtml = p.original_price ? `<span class="original-price">$${p.original_price.toFixed(2)}</span>` : '';
    
    html += `
      <div class="product-card">
        <div class="card-img-wrapper">
          <img src="${p.image_url}" alt="${p.name}" loading="lazy">
          ${badgeHtml}
        </div>
        <div class="card-body">
          <div class="card-category">${p.category}</div>
          <h3 class="card-title">${p.name}</h3>
          <p class="card-desc">${p.description}</p>
          <div class="card-meta">
            <div class="price-box">
              <span class="current-price">$${p.price.toFixed(2)}</span>
              ${origPriceHtml}
            </div>
            <button class="btn-add-cart" data-id="${p.id}">
              <i class="fas fa-shopping-bag"></i> Add
            </button>
          </div>
        </div>
      </div>
    `;
  });

  elements.productGrid.innerHTML = html;

  // Add Cart Event Listeners
  elements.productGrid.querySelectorAll('.btn-add-cart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const pId = parseInt(btn.getAttribute('data-id'));
      addToCart(pId);
    });
  });

  // Card Quick Detail View Click
  elements.productGrid.querySelectorAll('.product-card').forEach((card, index) => {
    card.addEventListener('click', () => {
      openProductDetail(state.products[index]);
    });
  });
}

// Cart State Operations
function addToCart(productId) {
  const prod = state.products.find(p => p.id === productId);
  if (!prod) return;

  if (prod.stock <= 0) {
    showToast('Sorry, this product is out of stock!', 'error');
    return;
  }

  const existing = state.cart.find(item => item.product_id === productId);
  if (existing) {
    if (existing.quantity >= prod.stock) {
      showToast(`Cannot add more. Max available stock is ${prod.stock}`, 'warning');
      return;
    }
    existing.quantity += 1;
  } else {
    state.cart.push({
      product_id: prod.id,
      name: prod.name,
      price: prod.price,
      image_url: prod.image_url,
      quantity: 1
    });
  }

  saveCart();
  updateCartBadge();
  showToast(`Added '${prod.name}' to cart!`);
}

function updateCartQty(productId, delta) {
  const item = state.cart.find(i => i.product_id === productId);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    state.cart = state.cart.filter(i => i.product_id !== productId);
  }

  saveCart();
  updateCartBadge();
  renderCartDrawer();
}

function saveCart() {
  localStorage.setItem('nexus_cart', JSON.stringify(state.cart));
}

function updateCartBadge() {
  const totalCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  if (elements.cartCountBadge) {
    elements.cartCountBadge.textContent = totalCount;
  }
}

function renderCartDrawer() {
  if (!elements.cartItemsContainer) return;

  if (state.cart.length === 0) {
    elements.cartItemsContainer.innerHTML = `
      <div style="text-align: center; padding: 3rem 1rem; color: var(--text-muted);">
        <i class="fas fa-shopping-basket" style="font-size: 2.5rem; margin-bottom: 1rem; color: var(--text-dim);"></i>
        <p>Your cart is empty</p>
      </div>
    `;
    elements.cartSubtotal.textContent = '$0.00';
    elements.cartDiscount.textContent = '-$0.00';
    elements.cartTotal.textContent = '$0.00';
    if (elements.checkoutBtn) elements.checkoutBtn.disabled = true;
    return;
  }

  if (elements.checkoutBtn) elements.checkoutBtn.disabled = false;

  let subtotal = 0;
  let html = '';

  state.cart.forEach(item => {
    const itemTotal = item.price * item.quantity;
    subtotal += itemTotal;

    html += `
      <div class="cart-item">
        <img src="${item.image_url}" alt="${item.name}" class="cart-item-img">
        <div class="cart-item-info">
          <div class="cart-item-title">${item.name}</div>
          <div class="cart-item-price">$${item.price.toFixed(2)} x ${item.quantity} = $${itemTotal.toFixed(2)}</div>
          <div class="qty-controls">
            <button class="qty-btn btn-minus" data-id="${item.product_id}">-</button>
            <span class="qty-val">${item.quantity}</span>
            <button class="qty-btn btn-plus" data-id="${item.product_id}">+</button>
          </div>
        </div>
      </div>
    `;
  });

  elements.cartItemsContainer.innerHTML = html;

  // Qty control listeners
  elements.cartItemsContainer.querySelectorAll('.btn-minus').forEach(btn => {
    btn.addEventListener('click', () => updateCartQty(parseInt(btn.getAttribute('data-id')), -1));
  });
  elements.cartItemsContainer.querySelectorAll('.btn-plus').forEach(btn => {
    btn.addEventListener('click', () => updateCartQty(parseInt(btn.getAttribute('data-id')), 1));
  });

  // Calculate totals
  const discount = state.appliedCoupon ? 10.00 : 0.00;
  const finalTotal = Math.max(0, subtotal - discount);

  elements.cartSubtotal.textContent = `$${subtotal.toFixed(2)}`;
  elements.cartDiscount.textContent = `-$${discount.toFixed(2)}`;
  elements.cartTotal.textContent = `$${finalTotal.toFixed(2)}`;
}

// Event Listeners & Modals
function setupEventListeners() {
  // Cart Drawer open/close
  const cartTrigger = document.getElementById('cartTriggerBtn');
  if (cartTrigger) {
    cartTrigger.addEventListener('click', () => {
      renderCartDrawer();
      elements.cartDrawer.classList.add('active');
    });
  }

  const closeCartBtn = document.getElementById('closeCartBtn');
  if (closeCartBtn) {
    closeCartBtn.addEventListener('click', () => {
      elements.cartDrawer.classList.remove('active');
    });
  }

  // Coupon Application
  if (elements.applyCouponBtn) {
    elements.applyCouponBtn.addEventListener('click', () => {
      const code = elements.couponInput.value.trim().toUpperCase();
      if (code === 'NEXUS10') {
        state.appliedCoupon = 'NEXUS10';
        showToast('Promo code NEXUS10 applied ($10 OFF)!', 'success');
        renderCartDrawer();
      } else {
        showToast('Invalid promo code. Try NEXUS10', 'error');
      }
    });
  }

  // Search & Filters
  if (elements.searchInput) {
    elements.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      loadProducts();
    });
  }

  if (elements.sortSelect) {
    elements.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      loadProducts();
    });
  }

  // Checkout Modal Trigger
  if (elements.checkoutBtn) {
    elements.checkoutBtn.addEventListener('click', () => {
      elements.cartDrawer.classList.remove('active');
      elements.checkoutModal.classList.add('active');
    });
  }

  // Close Checkout Modal
  const closeCheckoutBtn = document.getElementById('closeCheckoutBtn');
  if (closeCheckoutBtn) {
    closeCheckoutBtn.addEventListener('click', () => {
      elements.checkoutModal.classList.remove('active');
    });
  }

  // Checkout Form Submission
  if (elements.checkoutForm) {
    elements.checkoutForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const payload = {
        customer_name: document.getElementById('custName').value,
        customer_email: document.getElementById('custEmail').value,
        shipping_address: document.getElementById('custAddress').value,
        discount_amount: state.appliedCoupon ? 10.00 : 0.00,
        items: state.cart.map(i => ({ product_id: i.product_id, quantity: i.quantity }))
      };

      try {
        const res = await ApiClient.submitOrder(payload);
        if (res.success) {
          elements.checkoutModal.classList.remove('active');
          state.cart = [];
          saveCart();
          updateCartBadge();
          showInvoiceModal(res.data);
          showToast('Order placed successfully!', 'success');
        } else {
          showToast(res.error || 'Checkout failed', 'error');
        }
      } catch (err) {
        showToast('Server error placing order', 'error');
      }
    });
  }

  // Admin Add Product Form Trigger
  const openAddProductBtn = document.getElementById('openAddProductBtn');
  if (openAddProductBtn) {
    openAddProductBtn.addEventListener('click', () => {
      elements.addProductModal.classList.add('active');
    });
  }

  const closeAddProductBtn = document.getElementById('closeAddProductBtn');
  if (closeAddProductBtn) {
    closeAddProductBtn.addEventListener('click', () => {
      elements.addProductModal.classList.remove('active');
    });
  }

  if (elements.addProductForm) {
    elements.addProductForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const payload = {
        name: document.getElementById('prodName').value,
        category: document.getElementById('prodCategory').value,
        price: parseFloat(document.getElementById('prodPrice').value),
        original_price: document.getElementById('prodOrigPrice').value ? parseFloat(document.getElementById('prodOrigPrice').value) : null,
        stock: parseInt(document.getElementById('prodStock').value),
        badge: document.getElementById('prodBadge').value || null,
        image_url: document.getElementById('prodImg').value || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600&auto=format&fit=crop&q=80',
        description: document.getElementById('prodDesc').value
      };

      try {
        const res = await ApiClient.addProduct(payload);
        if (res.success) {
          elements.addProductModal.classList.remove('active');
          elements.addProductForm.reset();
          showToast(`Product '${payload.name}' added successfully!`, 'success');
          await loadAdminView();
          await loadCategories();
          await loadProducts();
        }
      } catch (err) {
        showToast('Error adding product', 'error');
      }
    });
  }

  // Close Product Detail Modal
  const closeDetailBtn = document.getElementById('closeDetailBtn');
  if (closeDetailBtn) {
    closeDetailBtn.addEventListener('click', () => {
      elements.productDetailModal.classList.remove('active');
    });
  }

  // Close Invoice Modal
  const closeInvoiceBtn = document.getElementById('closeInvoiceBtn');
  if (closeInvoiceBtn) {
    closeInvoiceBtn.addEventListener('click', () => {
      elements.invoiceModal.classList.remove('active');
    });
  }
}

// Product Quick View Modal
function openProductDetail(product) {
  const container = document.getElementById('productDetailContent');
  if (!container) return;

  const reviewsHtml = (product.reviews || []).map(r => `
    <div style="background: rgba(255,255,255,0.03); padding: 0.75rem; border-radius: var(--radius-sm); margin-bottom: 0.5rem;">
      <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
        <strong>${r.reviewer_name}</strong>
        <span style="color: var(--accent-amber);">★ ${r.rating}.0</span>
      </div>
      <p style="font-size:0.85rem; color: var(--text-muted);">${r.comment}</p>
    </div>
  `).join('');

  container.innerHTML = `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; align-items: center;">
      <img src="${product.image_url}" style="width:100%; border-radius:var(--radius-md); max-height:280px; object-fit:cover;">
      <div>
        <span style="color:var(--accent-cyan); font-size:0.8rem; font-weight:700;">${product.category}</span>
        <h2 style="font-family:var(--font-heading); margin-bottom:0.5rem;">${product.name}</h2>
        <div style="font-size:1.5rem; font-weight:800; color:#fff; margin-bottom:1rem;">$${product.price.toFixed(2)}</div>
        <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:1.5rem;">${product.description}</p>
        <button class="btn-primary" id="modalAddToCartBtn" style="width:100%;">
          <i class="fas fa-shopping-bag"></i> Add to Cart
        </button>
      </div>
    </div>
    <div style="margin-top: 2rem;">
      <h4 style="margin-bottom: 0.75rem;">Verified Reviews</h4>
      ${reviewsHtml || '<p style="color:var(--text-muted); font-size:0.85rem;">No reviews yet.</p>'}
    </div>
  `;

  elements.productDetailModal.classList.add('active');

  document.getElementById('modalAddToCartBtn').addEventListener('click', () => {
    addToCart(product.id);
    elements.productDetailModal.classList.remove('active');
  });
}

// Invoice Modal Display
function showInvoiceModal(order) {
  const container = document.getElementById('invoiceContent');
  if (!container) return;

  const itemsHtml = order.items.map(item => `
    <tr>
      <td>${item.product_name}</td>
      <td>${item.quantity}</td>
      <td>$${item.price.toFixed(2)}</td>
      <td>$${(item.price * item.quantity).toFixed(2)}</td>
    </tr>
  `).join('');

  container.innerHTML = `
    <div style="text-align: center; margin-bottom: 1.5rem;">
      <div style="width: 50px; height: 50px; background: rgba(16,185,129,0.2); color: var(--accent-emerald); border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 1.5rem; margin-bottom: 0.5rem;">
        <i class="fas fa-check"></i>
      </div>
      <h3 style="font-family: var(--font-heading);">Order Confirmed!</h3>
      <p style="color: var(--text-muted); font-size: 0.85rem;">Invoice Code: <strong>${order.order_code}</strong></p>
    </div>
    
    <div style="background: rgba(255,255,255,0.03); padding: 1rem; border-radius: var(--radius-md); margin-bottom: 1rem; font-size: 0.85rem;">
      <div><strong>Customer:</strong> ${order.customer_name} (${order.customer_email})</div>
      <div><strong>Shipping:</strong> ${order.shipping_address}</div>
      <div><strong>Date:</strong> ${new Date(order.created_at).toLocaleString()}</div>
    </div>

    <table class="custom-table" style="margin-bottom: 1rem;">
      <thead>
        <tr>
          <th>Item</th>
          <th>Qty</th>
          <th>Price</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>

    <div style="text-align: right; font-size: 1.1rem; font-weight: 700;">
      Total Paid: <span style="color: var(--accent-emerald);">$${order.total_amount.toFixed(2)}</span>
    </div>
  `;

  elements.invoiceModal.classList.add('active');
}

// Load Orders Management View
async function loadOrdersView() {
  try {
    const res = await ApiClient.getOrders();
    if (res.success && elements.ordersTableBody) {
      state.orders = res.data;
      
      let html = '';
      state.orders.forEach(order => {
        const statusBadge = order.status === 'Completed' ? 'badge-success' : 'badge-warning';
        const itemCount = order.items ? order.items.reduce((s, i) => s + i.quantity, 0) : 0;
        
        html += `
          <tr>
            <td><strong>${order.order_code}</strong></td>
            <td>${order.customer_name}<br><small style="color:var(--text-dim);">${order.customer_email}</small></td>
            <td>${itemCount} items</td>
            <td><strong>$${order.total_amount.toFixed(2)}</strong></td>
            <td><span class="badge ${statusBadge}">${order.status}</span></td>
            <td><small>${new Date(order.created_at).toLocaleDateString()}</small></td>
          </tr>
        `;
      });

      elements.ordersTableBody.innerHTML = html || '<tr><td colspan="6" style="text-align:center;">No orders recorded yet.</td></tr>';
    }
  } catch (err) {
    showToast('Failed to load orders history', 'error');
  }
}

// Load Admin Product Inventory View
async function loadAdminView() {
  try {
    const res = await ApiClient.getProducts();
    if (res.success && elements.adminTableBody) {
      let html = '';
      res.data.forEach(p => {
        const stockBadge = p.stock < 15 ? 'badge-warning' : 'badge-success';
        html += `
          <tr>
            <td><img src="${p.image_url}" style="width:40px; height:40px; border-radius:6px; object-fit:cover;"></td>
            <td><strong>${p.name}</strong></td>
            <td>${p.category}</td>
            <td>$${p.price.toFixed(2)}</td>
            <td><span class="badge ${stockBadge}">${p.stock} units</span></td>
            <td>
              <button class="btn-secondary btn-delete-prod" data-id="${p.id}" style="padding:0.3rem 0.6rem; font-size:0.75rem;">
                <i class="fas fa-trash"></i> Delete
              </button>
            </td>
          </tr>
        `;
      });

      elements.adminTableBody.innerHTML = html;

      elements.adminTableBody.querySelectorAll('.btn-delete-prod').forEach(btn => {
        btn.addEventListener('click', async () => {
          const pId = parseInt(btn.getAttribute('data-id'));
          if (confirm('Are you sure you want to delete this product?')) {
            await ApiClient.deleteProduct(pId);
            showToast('Product deleted', 'warning');
            loadAdminView();
            loadProducts();
          }
        });
      });
    }
  } catch (err) {
    showToast('Error loading inventory', 'error');
  }
}

// Load Executive Analytics View
async function loadAnalyticsView() {
  try {
    const res = await ApiClient.getAnalytics();
    if (res.success) {
      state.analytics = res.data;
      
      document.getElementById('kpiRevenue').textContent = `$${res.data.total_revenue.toLocaleString('en-US', {minimumFractionDigits: 2})}`;
      document.getElementById('kpiOrders').textContent = res.data.total_orders;
      document.getElementById('kpiAOV').textContent = `$${res.data.avg_order_value}`;
      document.getElementById('kpiItemsSold').textContent = res.data.items_sold;

      renderAnalyticsCharts(res.data);
    }
  } catch (err) {
    showToast('Failed to load analytics metrics', 'error');
  }
}

// Toast Notifications
function showToast(message, type = 'info') {
  if (!elements.toastContainer) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  
  let icon = 'fa-info-circle';
  if (type === 'success') icon = 'fa-check-circle';
  if (type === 'error') icon = 'fa-exclamation-circle';
  if (type === 'warning') icon = 'fa-exclamation-triangle';

  toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;
  elements.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

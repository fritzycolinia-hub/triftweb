/* ============================================================
   AATHRIFTSHOP — interactions
   ============================================================ */

const IDR = (n) =>
  'Rp ' + Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: 0 });

/* ---------- Toast ---------- */
function showToast(message, icon = 'bi-check-circle') {
  const root = document.getElementById('toastRoot');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'app-toast';
  el.innerHTML = `<i class="bi ${icon}"></i><span></span>`;
  el.querySelector('span').textContent = message;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 320);
  }, 2600);
}

/* ---------- Cart data ---------- */
async function fetchCart() {
  try {
    const res = await fetch('/get_cart_items', { headers: { 'Accept': 'application/json' } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

function updateCartBadge(items) {
  const badge = document.getElementById('cartCount');
  if (!badge) return;
  const count = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
  if (count > 0) {
    badge.hidden = false;
    badge.textContent = count > 99 ? '99+' : count;
  } else {
    badge.hidden = true;
  }
}

function cartItemHTML(item) {
  const pid = item.product_id;
  const image = item.image ? `/static/images/${item.image}` : '/static/images/logo.jpg';
  return `
    <div class="cart-item">
      <img src="${image}" alt="${item.name || ''}">
      <div class="cart-item-info">
        <strong>${item.name || 'Product'}</strong>
        <div class="price">${IDR(item.price)}</div>
        <div class="cart-qty">
          <button type="button" data-cart-action="minus" data-pid="${pid}" aria-label="Decrease">&minus;</button>
          <span>${item.quantity}</span>
          <button type="button" data-cart-action="plus" data-pid="${pid}" aria-label="Increase">&plus;</button>
        </div>
      </div>
      <button type="button" class="cart-item-remove" data-cart-action="remove" data-pid="${pid}" aria-label="Remove">
        <i class="bi bi-x-lg"></i>
      </button>
    </div>`;
}

async function updateCartSidebar() {
  const items = await fetchCart();
  updateCartBadge(items);

  const area = document.getElementById('cartArea');
  const empty = document.getElementById('emptyCartBox');
  const footer = document.getElementById('cartFooter');
  if (!area) return;

  if (items.length === 0) {
    area.innerHTML = '';
    area.hidden = true;
    if (empty) empty.hidden = false;
    if (footer) footer.hidden = true;
    return;
  }

  if (empty) empty.hidden = true;
  area.hidden = false;
  if (footer) footer.hidden = false;

  area.innerHTML = items.map(cartItemHTML).join('');

  const subtotal = items.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0);
  const st = document.getElementById('cartSubtotal');
  if (st) st.textContent = IDR(subtotal);
}

/* ---------- Cart actions ---------- */
async function cartAction(productId, action) {
  const endpoints = {
    plus: { url: '/add_to_cart_ajax', json: true },
    minus: { url: '/delete_cart_item', json: false },
    remove: { url: '/remove_cart_item', json: false },
  };
  const ep = endpoints[action];
  if (!ep) return;

  try {
    const opts = { method: 'POST', headers: { 'Accept': 'application/json' } };
    if (ep.json) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify({ product_id: productId });
    }
    const res = await fetch(ep.url, opts);
    const data = await res.json().catch(() => ({}));

    if (data.error === 'not_logged_in') {
      window.location.href = '/login';
      return;
    }
    if (data.error) {
      showToast(data.error, 'bi-exclamation-circle');
      return;
    }

    const onCartPage = !!document.getElementById('cartPageList');
    if (onCartPage) {
      window.location.reload();
    } else {
      await updateCartSidebar();
    }
  } catch (e) {
    showToast('Terjadi kesalahan, coba lagi.', 'bi-exclamation-circle');
  }
}

async function addToCartAjax(productId) {
  try {
    const res = await fetch('/add_to_cart_ajax', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ product_id: productId }),
    });
    const data = await res.json().catch(() => ({}));

    if (data.error === 'not_logged_in') {
      window.location.href = '/login';
      return;
    }
    if (data.success) {
      showToast('Ditambahkan ke cart');
      await updateCartSidebar();
      const offcanvas = document.getElementById('cartSidebar');
      if (offcanvas && window.bootstrap) {
        bootstrap.Offcanvas.getOrCreateInstance(offcanvas).show();
      }
    } else {
      showToast(data.error || 'Produk tidak tersedia', 'bi-exclamation-circle');
    }
  } catch (e) {
    showToast('Terjadi kesalahan, coba lagi.', 'bi-exclamation-circle');
  }
}

/* ---------- Event delegation ---------- */
document.addEventListener('click', (event) => {
  const cartBtn = event.target.closest('[data-cart-action]');
  if (cartBtn) {
    cartAction(cartBtn.dataset.pid, cartBtn.dataset.cartAction);
    return;
  }

  const addBtn = event.target.closest('[data-add-to-cart]');
  if (addBtn) {
    addToCartAjax(addBtn.dataset.addToCart);
  }
});

/* ---------- Scroll to products ---------- */
function scrollToProducts() {
  const target = document.getElementById('products');
  if (!target) return;
  const top = target.getBoundingClientRect().top + window.pageYOffset - 90;
  window.scrollTo({ top, behavior: 'smooth' });
}

/* ---------- Newsletter ---------- */
function initSubscribe() {
  const form = document.getElementById('subscribeForm');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = new FormData(form);
    try {
      const res = await fetch('/subscribe', { method: 'POST', body });
      const data = await res.json();
      if (data.success) {
        showToast('Terima kasih! Kamu sudah berlangganan.');
        form.reset();
      } else {
        showToast('Gagal mendaftar, coba lagi.', 'bi-exclamation-circle');
      }
    } catch (e) {
      showToast('Gagal mendaftar, coba lagi.', 'bi-exclamation-circle');
    }
  });
}

/* ---------- Active nav based on hash ---------- */
function setActivePair(parentKey, hashKey, childKey, useHash) {
  const parentLink = document.querySelector(`.nav-links [data-nav="${parentKey}"]`);
  const childLink = document.querySelector(`.nav-links [data-nav="${childKey}"]`);
  if (!parentLink || !childLink) return;

  const onThisPage = parentLink.classList.contains('active') || childLink.classList.contains('active');
  if (!onThisPage) return;

  const isChild = useHash && window.location.hash === hashKey;
  parentLink.classList.toggle('active', !isChild);
  childLink.classList.toggle('active', isChild);
}

function updateActiveNav() {
  setActivePair('home', '#products', 'shop', true);
  setActivePair('about', '#faq', 'faq', true);
}

window.addEventListener('hashchange', updateActiveNav);

/* ---------- Init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  updateCartSidebar();
  initSubscribe();
  updateActiveNav();

  const cartSidebar = document.getElementById('cartSidebar');
  if (cartSidebar) {
    cartSidebar.addEventListener('shown.bs.offcanvas', updateCartSidebar);
  }

  // Card image fallback
  document.querySelectorAll('img[data-fallback]').forEach((img) => {
    img.addEventListener('error', () => {
      if (!img.dataset.failed) {
        img.dataset.failed = '1';
        img.src = '/static/images/logo.jpg';
      }
    });
  });
});

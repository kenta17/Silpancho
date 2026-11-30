/* =============================================
   SUMAQ SILPANCHO – Lógica de la aplicación
   Carrito, navegación, QR, WhatsApp
   ============================================= */

// ── Estado del carrito ──────────────────────────────────────────
let cart = [];

// ── Navegación entre secciones ──────────────────────────────────
function goTo(id) {
  // Oculta todas las secciones
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active-section'));
  // Muestra la sección destino
  const target = document.getElementById(id);
  if (target) {
    target.classList.add('active-section');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // Actualiza el nav activo
  document.querySelectorAll('.nav-link').forEach(a => {
    a.classList.toggle('active', a.dataset.section === id);
  });
  // Cierra menú móvil
  document.querySelector('.main-nav').classList.remove('open');
}

// Listeners de navegación
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    goTo(link.dataset.section);
  });
});

// Hamburger
document.getElementById('hamburger').addEventListener('click', () => {
  document.querySelector('.main-nav').classList.toggle('open');
});

// ── Carrito ──────────────────────────────────────────────────────
function addToCart(name, price, qty = 1) {
  const existing = cart.find(i => i.name === name);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ name, price, qty });
  }
  renderCart();
  showToast(`✅ ${qty}x ${name} agregado`);
}

function addToCartQty(name, price, qtyId) {
  const qty = parseInt(document.getElementById('qty-' + qtyId)?.textContent || '1');
  addToCart(name, price, qty);
  // Reset qty a 1
  const el = document.getElementById('qty-' + qtyId);
  if (el) el.textContent = '1';
}

function changeQty(id, delta) {
  const el = document.getElementById('qty-' + id);
  if (!el) return;
  let val = parseInt(el.textContent) + delta;
  if (val < 1) val = 1;
  if (val > 20) val = 20;
  el.textContent = val;
}

function removeFromCart(index) {
  cart.splice(index, 1);
  renderCart();
}

function changeCartQty(index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }
  renderCart();
}

function clearCart() {
  if (cart.length === 0) return;
  if (confirm('¿Vaciar el carrito?')) {
    cart = [];
    renderCart();
  }
}

function renderCart() {
  const container = document.getElementById('cartItems');
  const footer    = document.getElementById('cartFooter');
  const badge     = document.getElementById('cartBadge');

  const totalItems = cart.reduce((s, i) => s + i.qty, 0);
  badge.textContent = totalItems;

  if (cart.length === 0) {
    container.innerHTML = '<p class="cart-empty">Tu carrito está vacío 🛒</p>';
    footer.style.display = 'none';
    return;
  }

  // Lee modalidad y hora actuales para mostrarlo en el resumen
  const modEl    = document.querySelector('input[name="cartModalidad"]:checked');
  const modalidad = modEl ? modEl.value : 'En Mesa';
  const hora      = document.getElementById('cartHora')?.value || '';
  const horaStr   = (modalidad === 'Recojo en Local' && hora) ? ` a las ${hora}` : '';

  // Resumen de modalidad visible en el carrito
  let summaryHTML = `
    <div class="cart-summary-box">
      ${modalidad === 'En Mesa'
        ? '🪑 <strong>En Mesa</strong> – Disfruta aquí en el local'
        : `🥡 <strong>Recojo en Local</strong>${horaStr ? ` – <strong>Hora: ${hora}</strong>` : ' – Sin hora indicada'}`
      }
    </div>`;

  container.innerHTML = summaryHTML + cart.map((item, idx) => `
    <div class="cart-item">
      <span class="ci-name">${item.name}</span>
      <div class="ci-controls">
        <button class="qty-btn" onclick="changeCartQty(${idx},-1)">−</button>
        <span class="ci-qty">${item.qty}</span>
        <button class="qty-btn" onclick="changeCartQty(${idx},1)">+</button>
      </div>
      <span class="ci-price">Bs. ${(item.price * item.qty).toFixed(0)}</span>
      <button class="ci-remove" onclick="removeFromCart(${idx})" title="Quitar">✕</button>
    </div>
  `).join('');

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById('cartTotal').textContent = `Bs. ${total.toFixed(0)}`;
  footer.style.display = 'block';
}

// Abre / cierra panel del carrito
function openCart() {
  document.getElementById('cartPanel').classList.add('open');
  document.getElementById('cartOverlay').classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  document.getElementById('cartPanel').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('show');
  document.body.style.overflow = '';
}

document.getElementById('cartToggle').addEventListener('click', openCart);
document.getElementById('cartClose').addEventListener('click', closeCart);
document.getElementById('cartOverlay').addEventListener('click', closeCart);
document.getElementById('clearCart').addEventListener('click', clearCart);
document.getElementById('openCartBtn').addEventListener('click', openCart);

// ── Enviar pedido por WhatsApp (desde carrito) ──────────────────
document.getElementById('sendOrder').addEventListener('click', () => {
  if (cart.length === 0) {
    showToast('⚠️ Agrega productos primero');
    return;
  }

  const modEl    = document.querySelector('input[name="cartModalidad"]:checked');
  const modalidad = modEl ? modEl.value : 'En Mesa';
  const hora      = document.getElementById('cartHora')?.value || '';

  if (modalidad === 'Recojo en Local' && !hora) {
    showToast('⏰ Indica la hora de recojo');
    document.getElementById('cartHora').focus();
    return;
  }

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  let msg = '🌟 *PEDIDO – Sumaq Silpancho* 🌟\n';
  msg += '━━━━━━━━━━━━━━━━━━━━━━━━\n';
  msg += `🍽️ *Modalidad:* ${modalidad}\n`;
  if (modalidad === 'Recojo en Local') {
    msg += `⏰ *Hora de recojo:* ${hora}\n`;
  }
  msg += '━━━━━━━━━━━━━━━━━━━━━━━━\n';
  cart.forEach(item => {
    msg += `▪️ ${item.qty}x ${item.name}  →  Bs. ${(item.price * item.qty).toFixed(0)}\n`;
  });
  msg += '━━━━━━━━━━━━━━━━━━━━━━━━\n';
  msg += `💰 *TOTAL: Bs. ${total.toFixed(0)}*\n`;
  msg += '🍲 *Incluye Sopa Blanca gratis*\n';
  msg += '━━━━━━━━━━━━━━━━━━━━━━━━\n';
  msg += '📍 Pasaje Topater entre Jaén y Santa Bárbara, Oruro\n';
  msg += '💵 Pago en efectivo';

  const encoded = encodeURIComponent(msg);
  window.open(`https://wa.me/59173669401?text=${encoded}`, '_blank');
});

// ── Mostrar/ocultar campo hora según modalidad (carrito) ─────────
function setupCartModalidadToggle() {
  const radios   = document.querySelectorAll('input[name="cartModalidad"]');
  const horaWrap = document.getElementById('cartHoraWrap');
  if (!horaWrap) return;

  radios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.value === 'Recojo en Local' && radio.checked) {
        horaWrap.style.display = 'block';
      } else {
        horaWrap.style.display = 'none';
        const h = document.getElementById('cartHora');
        if (h) h.value = '';
      }
      if (cart.length > 0) renderCart();
    });
  });

  // Re-renderiza resumen cuando cambia la hora seleccionada
  const horaInput = document.getElementById('cartHora');
  if (horaInput) {
    horaInput.addEventListener('change', () => { if (cart.length > 0) renderCart(); });
  }
}

// ── Formulario de contacto — solo mensaje/recomendación ──────────
function sendContact(e) {
  e.preventDefault();
  const name  = document.getElementById('cName').value.trim();
  const phone = document.getElementById('cPhone').value.trim();
  const msg   = document.getElementById('cMsg').value.trim();

  let text = `💬 *Mensaje para Sumaq Silpancho*\n`;
  text += `━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  text += `👤 *Nombre:* ${name}\n`;
  if (phone) text += `📞 *Teléfono:* ${phone}\n`;
  text += `━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  text += `💬 *Mensaje:*\n${msg}`;

  const encoded = encodeURIComponent(text);
  window.open(`https://wa.me/59173669401?text=${encoded}`, '_blank');
  e.target.reset();
  showToast('✅ Redirigiendo a WhatsApp...');
}

// ── Toast de notificaciones ──────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

// ── Código QR ────────────────────────────────────────────────────
function initQR() {
  const qrEl = document.getElementById('qrcode');
  if (!qrEl) return;
  qrEl.innerHTML = '';

  try {
    // eslint-disable-next-line no-undef
    new QRCode(qrEl, {
      text: 'https://wa.me/59173669401?text=Hola!%20Quiero%20hacer%20un%20pedido%20en%20Sumaq%20Silpancho%20%F0%9F%8D%BD%EF%B8%8F',
      width:  180,
      height: 180,
      colorDark:  '#3E1F00',
      colorLight: '#FFFFFF',
      correctLevel: QRCode.CorrectLevel.H
    });
  } catch (err) {
    // Fallback: imagen QR generada con API pública
    qrEl.innerHTML = `
      <img
        src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${
          encodeURIComponent('https://wa.me/59173669401?text=Hola!%20Quiero%20hacer%20un%20pedido%20en%20Sumaq%20Silpancho')
        }&color=3E1F00&bgcolor=FFFFFF"
        alt="QR WhatsApp"
        style="width:180px;height:180px;"
      />`;
  }
}

// ── Inicialización ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  renderCart();
  initQR();
  setupCartModalidadToggle();

  // Resalta el link de inicio al cargar
  document.querySelector('.nav-link[data-section="inicio"]')?.classList.add('active');
});

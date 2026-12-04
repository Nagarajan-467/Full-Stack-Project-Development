/* ==========================================================
   Ordergo | shared cart + orders store
   - Cart and orders live in localStorage so they survive page loads
   - Wires the existing ADD / stepper buttons on the menu pages
   - Adds the cart icon (with live count) to the existing navbar
   - Needs shared/menu-data.js to be loaded first
   ========================================================== */
(function () {
  "use strict";

  var script = document.currentScript;
  var ROOT = script.src.replace(/shared\/cart\.js.*$/, ""); /* absolute URL of /frontend/ */
  var CART_KEY = "ordergo_cart_v1";
  var ORDERS_KEY = "ordergo_orders_v1";
  var LAST_KEY = "ordergo_last_order_v1";

  var DELIVERY_FEE = 40;
  var FREE_DELIVERY_ABOVE = 500;
  var TAX_RATE = 0.05;
  var MAX_QTY = 20;

  var MENU = window.ORDERGO_MENU || [];
  var byId = {};
  MENU.forEach(function (m) { byId[m.id] = m; });

  var PLACEHOLDER =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
      '<rect width="400" height="300" fill="#fff1e0"/><text x="200" y="175" font-size="90" text-anchor="middle">🍽️</text></svg>'
    );

  /* ---------- storage helpers ---------- */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full/blocked */ }
  }

  /* ---------- formatting ---------- */
  function money(n) {
    return "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function money0(n) {
    return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  }
  function asset(path) { return path && /^(https?:|data:)/.test(path) ? path : ROOT + path; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- cart ---------- */
  function rawCart() {
    var c = read(CART_KEY, []);
    return Array.isArray(c) ? c : [];
  }
  /* Cart lines enriched with the live catalogue data (name, price, image) */
  function getCart() {
    return rawCart()
      .filter(function (l) { return byId[l.id] && l.qty > 0; })
      .map(function (l) {
        var m = byId[l.id];
        return { id: m.id, name: m.name, desc: m.desc, price: m.price, img: m.img, catLabel: m.catLabel, qty: l.qty };
      });
  }
  function save(cart) {
    write(CART_KEY, cart.map(function (l) { return { id: l.id, qty: l.qty }; }));
    window.dispatchEvent(new CustomEvent("ordergo:cart"));
  }
  function qtyOf(id) {
    var l = rawCart().filter(function (x) { return x.id === id; })[0];
    return l ? l.qty : 0;
  }
  function setQty(id, qty) {
    if (!byId[id]) return;
    qty = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(qty) || 0)));
    var cart = rawCart().filter(function (l) { return l.id !== id; });
    if (qty > 0) cart.push({ id: id, qty: qty });
    save(cart);
  }
  function add(id, n) { setQty(id, qtyOf(id) + (n || 1)); }
  function remove(id) { setQty(id, 0); }
  function clear() { save([]); }
  function count() {
    return getCart().reduce(function (s, l) { return s + l.qty; }, 0);
  }
  function totals(cart) {
    cart = cart || getCart();
    var subtotal = cart.reduce(function (s, l) { return s + l.price * l.qty; }, 0);
    var delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
    var tax = Math.round(subtotal * TAX_RATE * 100) / 100;
    return {
      subtotal: subtotal,
      delivery: delivery,
      tax: tax,
      total: Math.round((subtotal + delivery + tax) * 100) / 100,
      count: cart.reduce(function (s, l) { return s + l.qty; }, 0),
      freeAbove: FREE_DELIVERY_ABOVE,
      toFree: Math.max(0, FREE_DELIVERY_ABOVE - subtotal)
    };
  }

  /* ---------- orders ---------- */
  function newOrderId() {
    var orders = read(ORDERS_KEY, {});
    var id;
    do { id = "FD" + String(Math.floor(100000 + Math.random() * 900000)); } while (orders[id]);
    return id;
  }
  function saveOrder(order) {
    var orders = read(ORDERS_KEY, {});
    orders[order.id] = order;
    write(ORDERS_KEY, orders);
    write(LAST_KEY, order.id);
  }
  function getOrder(id) {
    var orders = read(ORDERS_KEY, {});
    return orders[String(id || "").replace(/^#/, "")] || null;
  }
  function lastOrderId() { return read(LAST_KEY, null); }

  /* ---------- toast ---------- */
  var toastEl, toastTimer;
  function toast(msg, opts) {
    opts = opts || {};
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "og-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.className = "og-toast show" + (opts.type ? " og-toast--" + opts.type : "");
    toastEl.innerHTML = "<span>" + esc(msg) + "</span>" +
      (opts.href ? '<a href="' + esc(opts.href) + '">' + esc(opts.linkText || "View") + "</a>" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, opts.duration || 2600);
  }

  /* ---------- navbar: cart icon + mobile menu ---------- */
  var CART_SVG =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/>' +
    '<circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21.5 8H6"/></svg>';

  function cartLink(extraClass) {
    var a = document.createElement("a");
    a.className = "cart-link " + (extraClass || "");
    a.href = ROOT + "cart/cart.html";
    a.setAttribute("aria-label", "View cart");
    a.innerHTML = CART_SVG + '<span class="cart-link__badge" data-cart-count>0</span>';
    return a;
  }

  function updateBadges() {
    var n = count();
    [].forEach.call(document.querySelectorAll("[data-cart-count]"), function (el) {
      el.textContent = n > 99 ? "99+" : n;
      el.hidden = n === 0;
    });
    [].forEach.call(document.querySelectorAll(".cart-link"), function (el) {
      el.setAttribute("aria-label", "View cart, " + n + (n === 1 ? " item" : " items"));
    });
  }

  function setupNavbar() {
    /* Pages that use the .nav / .nav__inner navbar */
    var inner = document.querySelector(".nav__inner");
    if (inner) {
      var login = inner.querySelector(".login");
      var cart = cartLink();
      if (document.body.dataset.page === "cart") cart.classList.add("is-active");
      inner.insertBefore(cart, login);

      var links = inner.querySelector(".nav__links");
      var toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "nav-burger";
      toggle.setAttribute("aria-label", "Open menu");
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML = "<span></span><span></span><span></span>";
      inner.appendChild(toggle);
      var setOpen = function (open) {
        links.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", open);
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      };
      toggle.addEventListener("click", function (e) { e.stopPropagation(); setOpen(!links.classList.contains("is-open")); });
      document.addEventListener("click", function (e) { if (!links.contains(e.target)) setOpen(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
      window.addEventListener("resize", function () { if (innerWidth > 760) setOpen(false); });
    }

    /* Home page navbar (.header-inner / .main-nav) */
    var hInner = document.querySelector(".header-inner");
    if (hInner) {
      var nav = hInner.querySelector(".main-nav");
      var loginWrap = nav.querySelector(".nav-login");
      loginWrap = loginWrap ? (loginWrap.closest("a") || loginWrap) : null;
      nav.insertBefore(cartLink("cart-link--desktop"), loginWrap);
      var toggleBtn = hInner.querySelector(".nav-toggle");
      hInner.insertBefore(cartLink("cart-link--mobile"), toggleBtn);
    }
    updateBadges();
  }

  /* ---------- menu pages: connect the existing ADD buttons ---------- */
  function setupMenuCards() {
    var cards = [].slice.call(document.querySelectorAll(".card[data-id]"));

    cards.forEach(function (card) {
      var id = card.dataset.id;
      var item = byId[id];
      if (!item || card.__wired) return;
      card.__wired = true;
      var addBtn = card.querySelector(".add");
      var stepper = card.querySelector(".stepper");
      var qtyEl = card.querySelector(".stepper__qty");
      var detailHref = ROOT + "food/food.html?id=" + encodeURIComponent(id);

      /* image + title open the food details page */
      var h3 = card.querySelector("h3");
      if (h3) h3.innerHTML = '<a class="card__link" href="' + detailHref + '">' + esc(item.name) + "</a>";
      var img = card.querySelector(".card__media > img");
      if (img) {
        img.style.cursor = "pointer";
        img.addEventListener("click", function () { location.href = detailHref; });
        img.addEventListener("error", function () { img.src = PLACEHOLDER; }, { once: true });
      }

      function render() {
        var q = qtyOf(id);
        qtyEl.textContent = q;
        addBtn.hidden = q > 0;
        stepper.hidden = q === 0;
      }
      addBtn.addEventListener("click", function () {
        add(id, 1);
        toast(item.name + " added to cart", { href: ROOT + "cart/cart.html", linkText: "View cart" });
      });
      stepper.addEventListener("click", function (e) {
        var b = e.target.closest("[data-step]");
        if (!b) return;
        setQty(id, qtyOf(id) + Number(b.dataset.step));
      });
      card.__render = render;
      render();
    });

  }
  window.addEventListener("ordergo:cart", function () {
    [].forEach.call(document.querySelectorAll(".card[data-id]"), function (c) { if (c.__render) c.__render(); });
  });

  /* keep tabs in sync */
  window.addEventListener("storage", function (e) {
    if (e.key === CART_KEY) window.dispatchEvent(new CustomEvent("ordergo:cart"));
  });
  window.addEventListener("ordergo:cart", updateBadges);

  /* ---------- public API ---------- */
  window.OrderGo = {
    ROOT: ROOT, MENU: MENU, PLACEHOLDER: PLACEHOLDER,
    item: function (id) { return byId[id] || null; },
    asset: asset, esc: esc, money: money, money0: money0, toast: toast,
    getCart: getCart, qtyOf: qtyOf, add: add, setQty: setQty, remove: remove, clear: clear,
    count: count, totals: totals,
    newOrderId: newOrderId, saveOrder: saveOrder, getOrder: getOrder, lastOrderId: lastOrderId,
    wireCards: setupMenuCards,
    url: function (p) { return ROOT + p; }
  };

  function init() {
    setupNavbar();
    setupMenuCards();
    /* any image that fails to load shows a neutral food placeholder instead of a broken icon */
    document.addEventListener("error", function (e) {
      var t = e.target;
      if (t && t.tagName === "IMG" && t.dataset.food !== undefined && t.src !== PLACEHOLDER) t.src = PLACEHOLDER;
    }, true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

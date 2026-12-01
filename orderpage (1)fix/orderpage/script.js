(function () {
  "use strict";

  var nav = document.getElementById("nav");
  var toTop = document.getElementById("toTop");

  /* Navbar shadow + back-to-top button appear while scrolling */
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    nav.classList.toggle("is-scrolled", y > 8);
    toTop.classList.toggle("is-visible", y > 400);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  toTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ---------- Quantity + totals ---------- */
  var items = Array.prototype.slice.call(document.querySelectorAll(".item"));
  var countEl = document.getElementById("count");
  var subtotalEl = document.getElementById("subtotal");
  var totalEl = document.getElementById("total");

  function money(n) {
    return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function updateTotals() {
    var count = 0;
    var sum = 0;
    items.forEach(function (item) {
      var qty = Number(item.dataset.qty);
      count += qty;
      sum += qty * Number(item.dataset.price);
    });
    countEl.textContent = count;
    subtotalEl.textContent = money(sum);
    totalEl.textContent = money(sum);
  }

  items.forEach(function (item) {
    var qtyEl = item.querySelector(".qty__n");
    var minus = item.querySelector('[data-step="-1"]');

    function render() {
      var qty = Number(item.dataset.qty);
      qtyEl.textContent = qty;
      minus.disabled = qty <= 1;
      qtyEl.classList.remove("is-bump");
      void qtyEl.offsetWidth; /* restart animation */
      qtyEl.classList.add("is-bump");
      updateTotals();
    }

    item.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-step]");
      if (!btn) return;
      var next = Number(item.dataset.qty) + Number(btn.dataset.step);
      item.dataset.qty = Math.max(1, Math.min(20, next));
      render();
    });

    minus.disabled = Number(item.dataset.qty) <= 1;
  });
  updateTotals();

  /* ---------- Card form ---------- */
  var nameEl = document.getElementById("cardName");
  var noEl = document.getElementById("cardNo");
  var expEl = document.getElementById("cardExp");
  var cvvEl = document.getElementById("cardCvv");
  var payNow = document.getElementById("payNow");
  var fields = [nameEl, noEl, expEl, cvvEl];

  noEl.addEventListener("input", function () {
    var digits = noEl.value.replace(/\D/g, "").slice(0, 16);
    noEl.value = digits.replace(/(.{4})/g, "$1 ").trim();
  });

  expEl.addEventListener("input", function () {
    var digits = expEl.value.replace(/\D/g, "").slice(0, 4);
    expEl.value = digits.length > 2 ? digits.slice(0, 2) + " / " + digits.slice(2) : digits;
  });

  cvvEl.addEventListener("input", function () {
    cvvEl.value = cvvEl.value.replace(/\D/g, "").slice(0, 4);
  });

  fields.forEach(function (el) {
    el.addEventListener("input", function () {
      el.parentElement.classList.remove("is-invalid");
    });
  });

  function validate() {
    var rules = [
      [nameEl, nameEl.value.trim().length > 1],
      [noEl, noEl.value.replace(/\D/g, "").length === 16],
      [expEl, /^\d{2} \/ \d{2}$/.test(expEl.value) && Number(expEl.value.slice(0, 2)) >= 1 && Number(expEl.value.slice(0, 2)) <= 12],
      [cvvEl, cvvEl.value.length >= 3]
    ];
    var firstBad = null;
    rules.forEach(function (r) {
      var ok = r[1];
      r[0].parentElement.classList.toggle("is-invalid", !ok);
      if (!ok && !firstBad) firstBad = r[0];
    });
    return firstBad;
  }

  function goToForm(el) {
    document.getElementById("payment").scrollIntoView({ behavior: "smooth", block: "center" });
    if (el) setTimeout(function () { el.focus({ preventScroll: true }); }, 450);
  }

  function pay() {
    var bad = validate();
    if (bad) {
      payNow.classList.remove("is-shake");
      void payNow.offsetWidth;
      payNow.classList.add("is-shake");
      goToForm(bad);
      return;
    }
    payNow.classList.add("is-busy");
    payNow.textContent = "Processing…";
    setTimeout(function () {
      payNow.classList.remove("is-busy");
      payNow.classList.add("is-done");
      payNow.textContent = "Payment successful";
      setTimeout(function () {
        payNow.classList.remove("is-done");
        payNow.textContent = "Pay now";
      }, 2200);
    }, 1200);
  }

  payNow.addEventListener("click", pay);

  /* Add Card -> smooth scroll to the card form; Pay Bills -> same check as Pay now */
  document.getElementById("addCard").addEventListener("click", function () {
    goToForm(nameEl);
  });
  document.getElementById("payBills").addEventListener("click", function () {
    if (validate()) {
      goToForm(fields.filter(function (f) { return f.parentElement.classList.contains("is-invalid"); })[0]);
    } else {
      pay();
    }
  });
})();

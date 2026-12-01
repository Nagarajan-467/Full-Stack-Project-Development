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

  /* Category chips: one selected at a time */
  var chips = document.querySelectorAll(".chip");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("is-selected", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
    });
  });

  /* Search filter */
  var search = document.getElementById("search");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".card"));
  var empty = document.getElementById("empty");

  search.addEventListener("input", function () {
    var q = search.value.trim().toLowerCase();
    var shown = 0;
    cards.forEach(function (card) {
      var match = !q || card.dataset.name.indexOf(q) !== -1;
      card.hidden = !match;
      if (match) shown++;
    });
    empty.hidden = shown !== 0;
  });

  /* Bookmark toggle */
  document.querySelectorAll(".bookmark").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var on = btn.getAttribute("aria-pressed") === "true";
      btn.setAttribute("aria-pressed", on ? "false" : "true");
    });
  });

  /* ADD -> quantity stepper */
  cards.forEach(function (card) {
    var add = card.querySelector(".add");
    var stepper = card.querySelector(".stepper");
    var qtyEl = card.querySelector(".stepper__qty");
    var qty = 0;
    if (!stepper) return; /* offer cards have no quantity stepper */

    function render() {
      qtyEl.textContent = qty;
      add.hidden = qty > 0;
      stepper.hidden = qty === 0;
    }

    add.addEventListener("click", function () {
      qty = 1;
      render();
    });

    stepper.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-step]");
      if (!btn) return;
      qty = Math.max(0, Math.min(20, qty + Number(btn.dataset.step)));
      render();
    });
  });
})();

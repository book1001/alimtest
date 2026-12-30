// Shared by all pages. Keep this file readable by iOS 12 Safari.
function onMediaChange(query, listener) {
  if (query.addEventListener) query.addEventListener("change", listener);
  else query.addListener(listener);
}

function scrollPanel(panel, options) {
  if (panel.scrollTo && "scrollBehavior" in document.documentElement.style) {
    panel.scrollTo(options);
  } else {
    panel.scrollTop = options.top;
  }
}

function prepareImageDialog(dialog) {
  if (typeof dialog.showModal === "function") return;
  let opener;
  dialog.classList.add("legacy-zoom");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.tabIndex = -1;
  dialog.showModal = function () {
    opener = document.activeElement;
    dialog.setAttribute("open", "");
    dialog.focus();
  };
  dialog.close = function () {
    dialog.removeAttribute("open");
    dialog.dispatchEvent(new Event("close"));
    if (opener) opener.focus();
  };
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") dialog.close();
    if (event.key === "Tab") event.preventDefault();
  });
}

const menuLayout = window.matchMedia("(max-width: 1100px)");
let menuOffset = 0;

function updateMenuOffset() {
  const bottom = document.getElementById("c-filter") ||
    document.querySelector("#menu-container .menu-list");
  const offset = menuLayout.matches && bottom ? bottom.getBoundingClientRect().bottom : 0;
  if (offset === menuOffset) return;

  menuOffset = offset;
  document.documentElement.style.setProperty("--menu-offset", offset + "px");
  window.dispatchEvent(new Event("menuoffsetchange"));
}

const menuSizeObserver = window.ResizeObserver
  ? new ResizeObserver(updateMenuOffset)
  : null;
const menuFilter = document.getElementById("c-filter");
if (menuFilter && menuSizeObserver) menuSizeObserver.observe(menuFilter, { box: "border-box" });
if (!menuSizeObserver) {
  if (menuFilter) {
    const changes = new MutationObserver(updateMenuOffset);
    changes.observe(menuFilter, { childList: true, subtree: true });
  }
  window.addEventListener("load", updateMenuOffset);
  if (document.fonts) document.fonts.ready.then(updateMenuOffset);
}
window.addEventListener("resize", updateMenuOffset);
updateMenuOffset();

fetch("/menu.html")
  .then(res => res.text())
  .then(html => {
    document.getElementById("menu-container").innerHTML = html;
    const menuList = document.querySelector("#menu-container .menu-list");
    if (menuList && menuSizeObserver) menuSizeObserver.observe(menuList, { box: "border-box" });
    updateMenuOffset();

    // const menuM = document.getElementById("menu-m");
    // const menuMbg = document.getElementById("menu-m-bg");
    const menuR = document.getElementById("menu-r");
    const menuButtons = document.querySelectorAll(".menu-btn");

    // // Mobile Btn: Open/Close
    // menuM.addEventListener("click", () => {
    //   menuR.classList.toggle("open");
    //   menuM.classList.toggle("active");
    //   menuMbg.style.display = menuM.classList.contains("active") ? "block" : "none";
    //   menuM.textContent = menuM.classList.contains("active") ? "close" : "menu";
    // });

    menuButtons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const href = btn.getAttribute("href");
        if (href) {
          menuR.classList.remove("open");
          // menuM.classList.remove("active");
          // menuMbg.style.display = "none";
          // menuM.textContent = "menu";

          window.location.href = href;
          e.preventDefault();
        }
      });
    });
  })
  .catch(err => console.error("Menu fetch error:", err));

// Keep lazy loading on browsers without IntersectionObserver.
function watchNearbyCards(panel, load) {
  const cards = Array.from(panel.querySelectorAll(".main"));
  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const viewport = panel.getBoundingClientRect();
      const nearby = cards.filter(card => {
        const rect = card.getBoundingClientRect();
        return rect.width && rect.bottom >= viewport.top - 800 &&
          rect.top <= viewport.bottom + 800;
      });
      nearby.forEach(load);
    });
  }
  panel.addEventListener("scroll", schedule, { passive: true });
  panel.addEventListener("load", schedule, true);
  window.addEventListener("resize", schedule);
  window.addEventListener("hashchange", schedule);
  new MutationObserver(schedule).observe(panel, {
    subtree: true, attributes: true, attributeFilter: ["style"]
  });
  const filter = document.getElementById("c-filter");
  if (filter) filter.addEventListener("click", schedule);
  cards.slice(0, 2).forEach(load);
  schedule();
}

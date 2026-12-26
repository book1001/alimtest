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

const menuSizeObserver = new ResizeObserver(updateMenuOffset);
const menuFilter = document.getElementById("c-filter");
if (menuFilter) menuSizeObserver.observe(menuFilter, { box: "border-box" });
window.addEventListener("resize", updateMenuOffset);
updateMenuOffset();

fetch("/menu.html")
  .then(res => res.text())
  .then(html => {
    document.getElementById("menu-container").innerHTML = html;
    const menuList = document.querySelector("#menu-container .menu-list");
    if (menuList) menuSizeObserver.observe(menuList, { box: "border-box" });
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
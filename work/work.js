let projectImageObserver = null;

const zoom = document.getElementById("media-zoom");
prepareImageDialog(zoom);
const preview = zoom.querySelector("img");
zoom.addEventListener("click", () => zoom.close());
zoom.addEventListener("close", () => preview.removeAttribute("src"));

function enableImageZoom(img, index) {
  img.draggable = false;
  img.tabIndex = 0;
  img.setAttribute("role", "button");
  img.setAttribute("aria-haspopup", "dialog");
  const figure = img.closest("figure");
  const caption = figure && figure.querySelector("figcaption");
  img.alt = img.alt || (caption && caption.textContent) || "Project image " + (index + 1);

  function enlarge(event) {
    event.preventDefault();
    preview.src = img.currentSrc || img.dataset.src || img.src;
    // preview.alt = img.alt;
    img.focus({ preventScroll: true });
    zoom.showModal();
  }

  img.addEventListener("click", enlarge);
  img.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") enlarge(event);
  });
}

const inlineDescription = window.matchMedia("only screen and (max-width:900px)");
const mobileWork = window.matchMedia("only screen and (max-width:600px)");
const projectsPanel = document.getElementById("c-projects");
const thumbnails = document.getElementById("c-thumbnails");
const projectList = document.getElementById("projects-main");

function placeDescriptions() {
  const cards = projectList.querySelectorAll(".main");
  document.querySelectorAll("#projects-sub > .sub").forEach(sub => {
    const card = cards[sub.dataset.index];
    const source = inlineDescription.matches ? sub : card;
    const destination = inlineDescription.matches ? card : sub;
    const header = source.querySelector(":scope > .main-header");
    const description = source.querySelector(":scope > .sub-description");
    if (header) destination.prepend(header);
    if (description) destination.appendChild(description);
  });
}

function closeProjects() {
  projectsPanel.classList.remove("active");
  thumbnails.classList.remove("active");
  document.body.style.backgroundColor = "";
}

function openProject(target, behavior) {
  if (!target || !projectList.contains(target) || target.style.display === "none") return;
  projectsPanel.classList.add("active");
  thumbnails.classList.add("active");
  loadImagesIn(target);
  scrollPanel(projectList, {
    top: target.offsetTop - menuOffset,
    behavior: mobileWork.matches ? "instant" : behavior
  });
  updateActiveSub();
}

document.getElementById("close").addEventListener("click", () => {
  filterSender(localStorage.getItem("activeFilter") || "all", null);
});

onMediaChange(inlineDescription, () => {
  placeDescriptions();
  updateActiveSub();
});

onMediaChange(mobileWork, () => {
  goToHash();
  updateActiveSub();
});

async function loadJson() {
  // const data = await fetch("https://script.googleusercontent.com/macros/echo?user_content_key=AUkAhnQ4Nbl_Ts97ieLuVrEEMuBz6XmlIefaRSWbdmhnTXRYSigh2aAhk3IaKIu7b8HiuaQYZ-6tcoVKDszBXP4FOTbUaM8a-UCXu7hDiYcj2ZZkah7q7mdd-26nGBZ7TpPbbWYRFtt-_DFzIa9dU9aYRkkKOX9CNamA3Q1Qd3MrMgVuS5512mI9FVxdMyAjOPXRZMjinf8calVUb5dxZ72sp2tf4hAOZ7GJL_JgA-UsCrMWY9x-yh0ZVwqll0cO2kP8szQS1bNZJOtNa8HeMQ-Xls1M2p66aw&lib=My2KGtrOoBALuBjhHiZrpperl11vINlR4")
  const data = await fetch("./work.json")
    .then(res => res.json());

  // -------------------------
  // FILTER 렌더링
  // -------------------------
  const filter = document.querySelector("#c-filter");
  filter.innerHTML = "";

  // -------------------------
  // Show All
  // -------------------------
  const showAllBtn = document.createElement("button");
  showAllBtn.classList.add('filter-showall');
  showAllBtn.textContent = "Show All";
  showAllBtn.onclick = () => filterSender("all");

  filter.appendChild(showAllBtn);


  for (const group of ["Category", "Year"]) {
    const items = data.Filter[group];
    if (!items || !items.length) continue;

    const divider = document.createElement("div");
    divider.className = "menu-divider";
    filter.appendChild(divider);

    const sortedItems = group === "Year" ? [...items].reverse() : items;
    for (const item of sortedItems) {
      const filterBtn = document.createElement("button");
      filterBtn.className = group === "Year" ? "filter-year" : "filter-category";
      filterBtn.textContent = item;
      filterBtn.setAttribute("onclick", `filterSender(${JSON.stringify(String(item))})`);
      filter.appendChild(filterBtn);
    }
  }

  // -------------------------
  // PROJECTS 렌더링
  // -------------------------
  const projects = document.querySelector("#projects-main");
  const mains = document.createElement("div");
  mains.className = "mains";
  projects.textContent = "";
  projects.appendChild(mains);

  const descriptionCol = document.querySelector("#projects-sub");
  descriptionCol.innerHTML = "";

  const thumbnailCol = document.getElementById("c-thumbnails");
  const thumbnailGrid = document.createElement("div");
  thumbnailGrid.className = "thumbnails";
  thumbnailCol.textContent = "";
  thumbnailCol.appendChild(thumbnailGrid);


  data.Projects.forEach((project, projectIndex) => {

    const card = document.createElement("div");

    const categories = project.Category
      .split(",")
      .map(category =>
        category.trim().replace(/\s+/g, "_")
      );

    const years = project.Year
      .split(",")
      .map(year =>
        `${year.trim()}`
        // `Y${year.trim()}`
      );

    card.classList.add(
      "main",
      "filterReceiver",
      ...categories,
      ...years
    );

    card.dataset.index = projectIndex;
    card.id = project.Identifier;

    // .sub 요소 생성
    const desc = document.createElement("div");

    desc.classList.add(
      "sub",
      "filterReceiver",
      ...categories,
      ...years
    );

    desc.dataset.index = projectIndex;
    const titleContainer = document.createElement("div");
    titleContainer.classList.add("main-header");
    // const subBlurContainer = document.createElement("div");
    // subBlurContainer.classList.add("sub-blur");
    // const subBgContainer = document.createElement("div");
    // subBgContainer.classList.add("");

    desc.appendChild(titleContainer);
    // desc.appendChild(subBlurContainer);
    // desc.appendChild(subBgContainer);

    const subImg = document.createElement("div");
    subImg.classList.add("sub-images");
    if (project.Images_Sub && project.Images_Sub.length) {
      const track = document.createElement("div");
      track.className = "sub-track";
      track.setAttribute("aria-hidden", "true");
      track.appendChild(subImg);
      card.appendChild(track);
    }

    // A~E 단일값들 출력
    Object.entries(project).forEach(([objectName, value]) => {

      if (!value || value.toString().trim() === "") return;

      // -------------------------
      // TITLE
      // -------------------------
      if (objectName === "Title") {
        const title = document.createElement("h2");
        title.classList.add("header-title");
        title.textContent = value;

        titleContainer.prepend(title);
      }

      // -------------------------
      // YEAR
      // -------------------------
      if (objectName === "Year") {
        const year = document.createElement("div");
        year.classList.add("header-year");
        year.textContent = value;

        titleContainer.appendChild(year);
      }

      // -------------------------
      // Images_Sub
      // -------------------------
      if (objectName === "Images_Sub") {
        subImg.innerHTML = prepareLazyImages(value.join(""));
      }

      // -------------------------
      // Images
      // -------------------------
      if (objectName === "Images") {
        const title = document.createElement("div");
        title.classList.add("main-images");
        title.innerHTML = prepareLazyImages(value.join(""));
        title.querySelectorAll("img").forEach(enableImageZoom);
        card.appendChild(title);
      }

      // -------------------------
      // Bg
      // -------------------------
      if (objectName === "Bg") {
        card.dataset.bg = value;
      }

      // -------------------------
      // Color
      // -------------------------
      if (objectName === "Color") {
        card.dataset.color = value;
      }

      // -------------------------
      // DESCRIPTION (HTML 허용)
      // -------------------------
      if (objectName === "Description") {
        const subDescription = document.createElement("div");
        subDescription.classList.add("sub-description");

        subDescription.innerHTML = prepareLazyImages(formatWorkDescription(value));

        desc.appendChild(subDescription);
      }

      // if (objectName === "Description") {
      //   const subDescription = document.createElement("div");
      //   subDescription.classList.add("sub-description");

      //   const subFilter = document.createElement("div");
      //   subFilter.classList.add("sub-filter");

      //   subFilter.innerHTML = prepareLazyImages(value.join(""));

      //   subDescription.appendChild(subFilter);
      //   desc.appendChild(subDescription);
      // }

      // -------------------------
      // Thumbnail
      // -------------------------
      if (objectName === "Thumbnail") {

        const categoryList = document.createElement("div");

        const categories = project.Category
          .split(",")
          .map(category =>
            category.trim().replace(/\s+/g, "_")
          );

        const years = project.Year
          .split(",")
          .map(year =>
            `${year.trim()}`
            // `Y${year.trim()}`
          );

        categoryList.classList.add(
          "thumbnail",
          "filterReceiver",
          ...categories,
          ...years
        );
      

        const atag = document.createElement("a");
        atag.href = "#" + project.Identifier;

        categoryList.addEventListener("click", (e) => {
          e.preventDefault();

          const url = new URL(window.location);

          const currentFilter = localStorage.getItem("activeFilter") || "all";

          url.hash = currentFilter === "all"
            ? project.Identifier
            : new URLSearchParams({ filter: currentFilter, id: project.Identifier }).toString();
          history.pushState(null, "", url);
          openProject(card, "smooth");
        });


        const img = document.createElement("img");
        img.classList.add("thumbnail-img");
        img.src = "./img_thumbnail/" + value;

        const thumbnailNumber = document.createElement("div");
        thumbnailNumber.className = "thumbnail-number";
        thumbnailNumber.textContent = String(thumbnailGrid.childElementCount + 1).padStart(2, "0");

        atag.appendChild(thumbnailNumber);
        atag.appendChild(img);
        categoryList.appendChild(atag);
        thumbnailGrid.appendChild(categoryList);
      }

    });

    mains.appendChild(card);
    descriptionCol.appendChild(desc);
  });

  placeDescriptions();
  initProjectImageObserver();
}

// loadJson();



loadJson().then(() => {

  const projectsMain = document.querySelector("#projects-main");
  projectsMain.addEventListener("scroll", updateActiveSub);

  updateMenuOffset();
  window.addEventListener("menuoffsetchange", updateActiveSub);
  updateActiveSub();

  const savedFilter = localStorage.getItem("activeFilter");

  if (savedFilter && savedFilter !== "all") {
    filterSender(savedFilter);
  }

  goToHash();
  window.addEventListener("hashchange", goToHash);

});


// Keep block markup and media intact. Inline formatting belongs inside the paragraph.
function formatWorkDescription(value) {
  const entries = Array.isArray(value) ? value : [value];
  return entries.map(entry => {
    const text = String(entry == null ? "" : entry).trim();
    if (!text) return "";
    if (/<\/?(?:p|div|h[1-6]|ul|ol|li|blockquote|pre|table|section|article|figure|img|picture|video|audio|iframe|svg|hr)\b/i.test(text)) {
      return text;
    }
    return "<p>" + text + "</p>";
  }).join("");
}

function prepareLazyImages(html) {

  return html.replace(
    /<img\b([^>]*?)\s+src=(["'])(.*?)\2/gi,
    (match, attrs, quote, src) => {
      if (/\sdata-src=/i.test(attrs)) return match;
      return `<img${attrs} data-src=${quote}${src}${quote}`;
    }
  );
}

function initProjectImageObserver() {

  const container = document.querySelector("#projects-main");

  if (!window.IntersectionObserver) {
    watchNearbyCards(container, loadImagesIn);
    return;
  }

  if (projectImageObserver) {
    projectImageObserver.disconnect();
  }

  projectImageObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      loadImagesIn(entry.target);
      projectImageObserver.unobserve(entry.target);
    });
  }, {
    root: container,
    rootMargin: "800px 0px"
  });

  document.querySelectorAll(".main").forEach((project, index) => {
    projectImageObserver.observe(project);

    if (index < 2) {
      loadImagesIn(project);
      projectImageObserver.unobserve(project);
    }
  });
}

function loadImagesIn(container) {

  if (!container) return;

  container.querySelectorAll("img[data-src]").forEach(img => {
    img.src = img.dataset.src;
    img.removeAttribute("data-src");
  });
}


function filterSender(filterName, id = mobileWork.matches ? null : parseHashParams().id) {
  if (mobileWork.matches && !id) closeProjects();

  localStorage.setItem("activeFilter", filterName);

  const url = new URL(window.location);



  // 필터 없음 + id만 있음
  if (filterName === "all") {

    if (id) {
      url.hash = id;          // #FrozenIslandLive
    } else {
      url.hash = "";
    }

  } else {

    const params = new URLSearchParams();

    params.set("filter", filterName);

    if (id) {
      params.set("id", id);
    }

    url.hash = params.toString();
  }

  history.replaceState(null, "", url);

  const receivers = document.querySelectorAll(".filterReceiver");

  receivers.forEach(receiver => {
    if (
      filterName === "all" ||
      receiver.classList.contains(filterName)
    ) {
      receiver.style.display = "";
    } else {
      receiver.style.display = "none";
    }
  });


  updateActiveSub();
}



function parseHashParams() {
  const hash = window.location.hash.replace("#", "");

  // #BarcodeBand 지원
  if (
    hash &&
    !hash.includes("=") &&
    !hash.includes("&")
  ) {
    return {
      filter: null,
      id: hash
    };
  }

  const params = new URLSearchParams(hash);

  return {
    filter: params.get("filter"),
    id: params.get("id")
  };
}


const subTrigger = 100;


// All visible dividers share the current body background.
function updateDividerColor() {
  const background = getComputedStyle(document.body).backgroundColor;
  const [red, green, blue] = background.match(/[0-9.]+/g).map(Number);
  const brightness = 0.299 * red + 0.587 * green + 0.114 * blue;
  document.body.style.setProperty("--divider-color", brightness < 128 ? "gray" : "black");
}

updateDividerColor();
let dividerFrame;
function trackBodyBackground(event) {
  if (event.target !== document.body || event.propertyName !== "background-color") return;
  cancelAnimationFrame(dividerFrame);
  function refresh() {
    updateDividerColor();
    dividerFrame = requestAnimationFrame(refresh);
  }
  if (event.type === "transitionstart") refresh();
  else updateDividerColor();
}
for (const type of ["transitionstart", "transitionend", "transitioncancel"]) {
  document.body.addEventListener(type, trackBodyBackground);
}

function updateActiveSub() {
  if (mobileWork.matches && !projectsPanel.classList.contains("active")) return;

  const mains = document.querySelectorAll(
    ".main:not([style*='display: none'])"
  );

  const subs = document.querySelectorAll(".sub");

  // 전부 숨김
  subs.forEach(sub => {
    sub.classList.remove("active");
  });

  const previousImage = document.querySelector(".sub-images.active");
  if (mains.length === 0) {
    if (previousImage) previousImage.classList.remove("active");
    return;
  }

  let activeIndex = 0;

  mains.forEach((main, index) => {

    const rect = main.getBoundingClientRect();
    main.classList.toggle("at-top", rect.top <= 0);

    if (rect.top <= Math.max(subTrigger, menuOffset) + 0.5) {
      activeIndex = index;
    }

  });

  const activeMain = mains[activeIndex];

  const bgColor = activeMain.dataset.bg || "black";

  // Background color
  document.querySelectorAll(".sub-bg").forEach(el => {
    el.style.backgroundColor = bgColor;
  });

  // Image invert
  document.querySelectorAll(".sub-description img").forEach(img => {
    img.style.filter = bgColor === "white"
      ? "invert(1)"
      : "invert(0)";
  });

  // Background color
  // document.querySelectorAll(".sub-bg").forEach(el => {
  //   el.style.backgroundColor = activeMain.dataset.bg || "black";
  // });
  // const projectsMain = document.querySelector("#projects-sub");
  // projectsMain.style.backgroundColor = activeMain.dataset.bg || "black";
  if (document.body.style.backgroundColor !== bgColor) {
    projectsPanel.dataset.bg = bgColor;
    document.body.style.backgroundColor = bgColor;
    updateDividerColor();
  }

  // Description color
  // document.querySelector("#projects-sub").style.setProperty(
  //   "--description-color", activeMain.dataset.color || "black"
  // );

  const targetIndex = activeMain.dataset.index;

  const targetSub = document.querySelector(
    `.sub[data-index="${targetIndex}"]`
  );

  const image = activeMain.querySelector(".sub-images");
  if (previousImage && previousImage !== image) previousImage.classList.remove("active");
  if (targetSub) {
    if (image) {
      image.classList.add("active");
      loadImagesIn(image);
    }
    targetSub.classList.add("active");
    loadImagesIn(inlineDescription.matches ? activeMain : targetSub);
  }

}


function goToHash() {
  const { filter, id } = parseHashParams();

  const activeFilter =
    filter || localStorage.getItem("activeFilter") || "all";

  filterSender(activeFilter, id);
  if (id) openProject(document.getElementById(id), "auto");
}

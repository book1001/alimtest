async function loadIndexPreview() {
  const response = await fetch("./index.json");
  if (!response.ok) throw new Error("index.json: " + response.status);
  const entries = await response.json();
  if (!entries.length) return;

  const key = "indexPreview:lastIndex";
  let previous = -1;
  try {
    previous = Number(sessionStorage.getItem(key) || -1);
  } catch (error) {
    // Storage may be disabled. Still render a random preview.
  }

  const choices = entries.map((_, index) => index)
    .filter(index => entries.length === 1 || index !== previous);
  const selected = choices[Math.floor(Math.random() * choices.length)];
  const entry = entries[selected];

  const preview = document.getElementById("index-preview");
  const fallback = preview.lastElementChild || preview;

  for (const [field, value] of Object.entries(entry)) {
    if (!/^(Text|Img)\d+$/.test(field)) continue;

    const id = "index-" + field.toLowerCase();
    let slot = document.getElementById(id);
    if (!slot) {
      slot = document.createElement("div");
      slot.id = id;
      fallback.appendChild(slot);
    }

    if (field.startsWith("Text")) {
      slot.innerHTML = Array.isArray(value) ? value.join("") : (value == null ? "" : value);
      continue;
    }

    if (!Array.isArray(value) || !value[0]) continue;
    const [src, href, style] = value;
    const img = document.createElement("img");
    img.src = src;
    if (typeof style === "string" && style.trim()) {
      img.setAttribute("style", style);
    }
    img.alt = href ? href.split("#")[1] || "View project" : "";
    if (href) {
      const link = document.createElement("a");
      link.href = href;
      link.appendChild(img);
      slot.textContent = "";
      slot.appendChild(link);
    } else {
      slot.textContent = "";
      slot.appendChild(img);
    }
  }

  try {
    sessionStorage.setItem(key, String(selected));
  } catch (error) {
    // The preview remains usable without storage.
  }
}

loadIndexPreview().catch(console.error);

async function loadJson() {
  const data = await fetch("./work/work.json")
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
  const thumbnailCol = document.getElementById("c-thumbnails");
  const thumbnailGrid = document.createElement("div");
  thumbnailGrid.className = "thumbnails";
  thumbnailCol.textContent = "";
  thumbnailCol.appendChild(thumbnailGrid);


  const indexList = document.querySelector("#index-list");
  indexList.textContent = "";

  data.Projects.forEach((project, projectIndex) => {
    const item = document.createElement("div");
    item.className = "list-item";

    const fields = {
      number: String(projectIndex + 1).padStart(2, "0"),
      title: project.Title,
      year: project.Year,
      category: project.Category
    };

    for (const [name, value] of Object.entries(fields)) {
      const span = document.createElement("span");
      span.className = "list-" + name;
      span.textContent = (value == null ? "" : value);
      item.appendChild(span);
    }

    const link = document.createElement("a");
    link.href = "./work/#" + project.Identifier;
    link.style.display = "block";
    link.appendChild(item);
    indexList.appendChild(link);

    // A~E 단일값들 출력
    Object.entries(project).forEach(([objectName, value]) => {

      if (!value || value.toString().trim() === "") return;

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
        atag.href = "./work/#" + project.Identifier;

        const img = document.createElement("img");
        img.classList.add("thumbnail-img");
        img.src = "./work/img_thumbnail/" + value;

        const thumbnailNumber = document.createElement("div");
        thumbnailNumber.className = "thumbnail-number";
        thumbnailNumber.textContent = String(thumbnailGrid.childElementCount + 1).padStart(2, "0");

        atag.appendChild(thumbnailNumber);
        atag.appendChild(img);
        categoryList.appendChild(atag);
        item.addEventListener("mouseenter", () => {
          categoryList.classList.add("list-match");
          thumbnailCol.classList.add("list-hover");
        });
        item.addEventListener("mouseleave", () => {
          thumbnailCol.classList.remove("list-hover");
          categoryList.classList.remove("list-match");
        });

        thumbnailGrid.appendChild(categoryList);
      }

    });

  });
}

// loadJson();

loadJson().then(() => {

  // 🔥 필터 복원
  const savedFilter = localStorage.getItem("activeFilter");

  if (savedFilter && savedFilter !== "all") {
    filterSender("all");
  }

});

// loadJson().then(() => {

//   // 🔥 필터 복원
//   const savedFilter = localStorage.getItem("activeFilter");

//   if (savedFilter && savedFilter !== "all") {
//     filterSender(savedFilter);
//   }
  
// });



function filterSender(filterName) {

  localStorage.setItem("activeFilter", filterName);

  const url = new URL(window.location);

  // 🔥 현재 id 유지
  const { id } = parseHashParams();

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
  

  // updateActiveSub();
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

let projectImageObserver = null;

let isNavigating = false;
let navigationToken = 0;

// Only allow inline formatting and safe links in the thumbnail and side label.
function renderNewsText(root, value) {
  const template = document.createElement("template");
  template.innerHTML = Array.isArray(value) ? value.join("") : String((value == null ? "" : value));
  for (const el of template.content.querySelectorAll("*")) {
    if (!["B", "I", "S", "U", "A", "BR"].includes(el.tagName)) {
      el.replaceWith(...el.childNodes);
      continue;
    }
    const href = (el.getAttribute("href") || "").trim();
    const newTab = el.getAttribute("target") === "_blank";
    for (const attr of el.getAttributeNames()) el.removeAttribute(attr);
    if (el.tagName !== "A") continue;
    if (!href || !/^(?:https?:\/\/|mailto:|tel:|#|\/|\.\.?\/)/i.test(href)) {
      el.replaceWith(...el.childNodes);
      continue;
    }
    el.setAttribute("href", href);
    if (newTab) {
      el.target = "_blank";
      el.rel = "noopener noreferrer";
    }
    el.style.pointerEvents = "auto";
  }
  root.textContent = "";
  root.appendChild(template.content);
}

// Keep existing markup intact and wrap each plain-text entry separately.
function formatNewsDescription(value, wrapInlineText = false) {
  const entries = Array.isArray(value) ? value : [value];
  return entries.map(entry => {
    const text = String(entry == null ? "" : entry);
    if (!text.trim()) return "";
    if (wrapInlineText && /<(?:a|i|s)(?:\s|>)/i.test(text)) {
      // Wrap links, italics and strikethrough in paragraphs. Leave existing paragraphs, captions and media intact.
      const template = document.createElement("template");
      template.innerHTML = text;
      const inlineOnly = !template.content.querySelector(
        ":not(a):not(b):not(i):not(u):not(s):not(strong):not(em):not(span):not(br):not(small):not(sup):not(sub)"
      );
      if (inlineOnly && !/<\/(?:p|div|figcaption|figure|li|h[1-6])\s*>/i.test(text)) {
        return "<p>" + text + "</p>";
      }
    }
    if (/<\/?[a-z][\w:-]*(?:\s[^>]*)?\/?>|<!--/i.test(text)) return text;
    return "<p>" + text + "</p>";
  }).join("");
}

async function loadJson() {
  // const data = await fetch("https://script.google.com/macros/s/AKfycbxvpD64exjljf4m2On947olbtx7avDKCze8s_riyF11cVBl83TOoYOV03uhooulBPoq6A/exec")
  const data = await fetch("./news.json")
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
  const newsMain = document.querySelector("#news-main");
  const newsBlocks = document.querySelector("#news-blocks");

  const blocks = document.createElement("div");
  blocks.className = "blocks";
  const mains = document.createElement("div");
  mains.className = "mains";

  newsBlocks.textContent = "";
  newsBlocks.appendChild(blocks);
  newsMain.textContent = "";
  newsMain.appendChild(mains);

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

    const contentsHTML = formatNewsDescription(project.Main)
      + formatNewsDescription(project.Description, true)
      + formatNewsDescription(project.Description_Kr);




    // A~E 단일값들 출력
    Object.entries(project).forEach(([objectName, value]) => {

      if (!value || value.toString().trim() === "") return;

      // -------------------------
      // Thumbnail
      // -------------------------
      if (objectName === "Thumbnail") {
        const categoryList = document.createElement("div");


        // -------------------------
        // Img
        // -------------------------
        const atag = document.createElement("a");
        atag.href = "#" + project.Identifier;

        if (contentsHTML) {
          categoryList.classList.add("clickable");
        }

        categoryList.addEventListener("click", (e) => {
          const link = e.target.closest("a");
          // Keep inline links and modified link clicks native.
          if (e.defaultPrevented || (link && link !== atag)) return;
          if (link && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
          e.preventDefault();

          const target = document.getElementById(project.Identifier);

          if (!target) return;

          const url = new URL(window.location);
          const currentFilter = localStorage.getItem("activeFilter") || "all";

          if (currentFilter !== "all") {

            const params = new URLSearchParams();

            params.set("filter", currentFilter);
            params.set("id", project.Identifier);

            url.hash = params.toString();

          } else {

            url.hash = project.Identifier;

          }

          history.pushState(null, "", url);

          openProject(project.Identifier);

        });



        const img = document.createElement("img");
        img.classList.add("block-img");
        img.src = "../2_img_news/" + value;

        atag.appendChild(img);
        categoryList.appendChild(atag);
        

        // -------------------------
        // Title
        // -------------------------
        if (project.Title) {
          const blcokHeader = document.createElement("div");
          blcokHeader.classList.add("block-header");

          const title = document.createElement("h4");
          title.classList.add("header-title");
          renderNewsText(title, project.Title);

          if (contentsHTML) {
            const icon = document.createElement("span");
            icon.classList.add("material-symbols-outlined");
            icon.textContent = "circle";
            // icon.textContent = "○";

            // title.prepend(icon);
            title.appendChild(icon);
          }

          blcokHeader.appendChild(title);
          categoryList.appendChild(blcokHeader);
        }

        // -------------------------
        // Date
        // -------------------------
        if (project.Date) {
          const blockDate = document.createElement("div");
          blockDate.classList.add("block-date");

          // const date = document.createElement("h5");
          // date.classList.add("header-title");
          // renderNewsText(date, project.Date);
          renderNewsText(blockDate, project.Date);

          // blockDate.appendChild(date);
          categoryList.appendChild(blockDate);
        }

        // Location
        const locations = [].concat(project.Location).filter(value => String((value == null ? "" : value)).trim());
        if (locations.length) {
          const blockLocation = document.createElement("div");
          blockLocation.className = "block-location";
          const place = document.createElement("p");
          // place.className = "header-title";
          renderNewsText(place, locations.join("<br>"));
          blockLocation.appendChild(place);
          categoryList.appendChild(blockLocation);
        }

        // -------------------------
        // Note
        // -------------------------
        if (project.Note) {
          const blockNote = document.createElement("div");
          blockNote.classList.add("block-note");

          // const note = document.createElement("p");
          // note.classList.add("header-title");
          // renderNewsText(note, project.Note);

          renderNewsText(blockNote, project.Note);

          // blockNote.appendChild(note);
          categoryList.appendChild(blockNote);
        }


        // -------------------------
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
          "block",
          "filterReceiver",
          ...categories,
          ...years
        );
  
        categoryList.dataset.index = projectIndex;
        categoryList.dataset.identifier = project.Identifier;

        blocks.appendChild(categoryList);
      }

    });

    if (contentsHTML) {
      const line = document.createElement("div");
      line.className = "news-divider";
      line.setAttribute("aria-hidden", "true");
      line.appendChild(document.createElement("hr"));
      const label = document.createElement("div");
      label.className = "news-side-label";
      renderNewsText(label, [project.Title, project.Date].filter(Boolean).join(" — "));
      const contents = document.createElement("div");
      contents.className = "news-contents";
      contents.innerHTML = prepareLazyImages(contentsHTML);

      card.append(line, label, contents);
      mains.appendChild(card);
    }

  });

  initProjectImageObserver();
}

// loadJson();



loadJson().then(() => {

  const newsMain = document.querySelector("#news-main");
  // Exclude the first pixel so a 1px rule disappears at the viewport edge.
  const rules = newsMain.querySelectorAll(".news-divider hr");
  function applyDividerVisibility(hr, top) {
    hr.style.visibility = !mobileNews.matches && top <= 0 ? "hidden" : "";
  }
  const dividerObserver = window.IntersectionObserver
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          applyDividerVisibility(entry.target, entry.boundingClientRect.top);
        }
      }, { root: newsMain, rootMargin: "-1px 0px 0px 0px", threshold: 0.01 })
    : null;

  function syncDividerVisibility() {
    if (dividerObserver) dividerObserver.disconnect();
    rules.forEach(hr => {
      if (mobileNews.matches) hr.style.removeProperty("visibility");
      else if (dividerObserver) dividerObserver.observe(hr);
      else applyDividerVisibility(hr, hr.getBoundingClientRect().top);
    });
  }
  if (!dividerObserver) {
    newsMain.addEventListener("scroll", syncDividerVisibility, { passive: true });
    newsMain.addEventListener("load", syncDividerVisibility, true);
    window.addEventListener("resize", syncDividerVisibility);
  }
  onMediaChange(mobileNews, syncDividerVisibility);
  syncDividerVisibility();

  newsMain.addEventListener("scroll", updateActiveSub, { passive: true });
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

  const newsMain = document.querySelector("#news-main");

  if (!window.IntersectionObserver) {
    watchNearbyCards(newsMain, loadImagesIn);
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
    root: newsMain,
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

function loadImagesIn(newsMain) {

  if (!newsMain) return;

  newsMain.querySelectorAll("img[data-src]").forEach(img => {
    img.src = img.dataset.src;
    img.removeAttribute("data-src");
  });
}


const mobileNews = window.matchMedia("only screen and (max-width: 750px)");

function closeNews() {
  document.body.classList.remove("news-open");
  setActiveProject(null);
}

document.getElementById("close").addEventListener("click", () => {
  filterSender(localStorage.getItem("activeFilter") || "all", null);
});

onMediaChange(mobileNews, () => {
  navigationToken++;
  isNavigating = false;
  closeNews();
  updateActiveSub();
});

function filterSender(filterName, id = mobileNews.matches ? null : parseHashParams().id) {

  navigationToken++;
  isNavigating = false;
  
  localStorage.setItem("activeFilter", filterName);

  const url = new URL(window.location);

  if (document.body.classList.contains("news-open")) closeNews();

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


function getNewsContentTop(newsMain) {
  const top = newsMain.getBoundingClientRect().top + newsMain.clientTop;
  const mains = newsMain.querySelector(".mains");
  const marginTop = mains ? parseFloat(getComputedStyle(mains).marginTop) : 0;
  return top + (marginTop || 0);
}

function updateActiveSub() {

  // 클릭으로 이동 중일 때는 active 변경 금지
  if (isNavigating) return;

  const newsMain = document.querySelector("#news-main");

  const mains = [...newsMain.querySelectorAll(".main")]
    .filter(main => main.getClientRects().length > 0);

  if (mains.length === 0) {
    setActiveProject(null);
    return;
  }

  const newsMainTop = getNewsContentTop(newsMain);

  let activeMain = mains[0];

  mains.forEach(main => {

    const rect = main.getBoundingClientRect();

    if (rect.top <= newsMainTop + 5) {
      activeMain = main;
    }

  });

  setActiveProject(activeMain.id);

}

// function updateActiveSub() {

//   const mains = document.querySelectorAll(
//     ".main:not([style*='display: none'])"
//   );

//   const subs = document.querySelectorAll(".sub");
//   const thumbnails = document.querySelectorAll(".thumbnail");

//   // 기존 active 제거
//   subs.forEach(sub => {
//     sub.classList.remove("active");
//   });

//   thumbnails.forEach(thumbnail => {
//     thumbnail.classList.remove("active");
//   });

//   if (mains.length === 0) return;

//   let activeIndex = 0;

//   mains.forEach((main, index) => {

//     const rect = main.getBoundingClientRect();

//     if (rect.top <= 100) {
//       activeIndex = index;
//     }

//   });

//   const activeMain = mains[activeIndex];
//   const targetIndex = activeMain.dataset.index;

//   const targetSub = document.querySelector(
//     `.sub[data-index="${targetIndex}"]`
//   );

//   if (targetSub) {
//     targetSub.classList.add("active");
//     loadImagesIn(targetSub);
//   }

//   // 현재 main에 해당하는 thumbnail 활성화
//   const targetThumbnail = document.querySelector(
//     `.thumbnail[data-index="${targetIndex}"]`
//   );

//   if (targetThumbnail) {
//     targetThumbnail.classList.add("active");
//   }

// }

// function updateActiveSub() {

//   const mains = document.querySelectorAll(
//     ".main:not([style*='display: none'])"
//   );

//   const subs = document.querySelectorAll(".sub");

//   // 전부 숨김
//   subs.forEach(sub => {
//     sub.classList.remove("active");
//   });

//   if (mains.length === 0) return;

//   let activeIndex = 0;

//   mains.forEach((main, index) => {

//     const rect = main.getBoundingClientRect();

//     if (rect.top <= 100) {
//       activeIndex = index;
//     }

//   });

//   const activeMain = mains[activeIndex];

//   const targetIndex = activeMain.dataset.index;

//   const targetSub = document.querySelector(
//     `.sub[data-index="${targetIndex}"]`
//   );

//   if (targetSub) {
//     targetSub.classList.add("active");
//     loadImagesIn(targetSub);
//   }

// }


async function openProject(identifier, behavior = "smooth") {

  const newsMain = document.querySelector("#news-main");
  const target = document.getElementById(identifier);

  if (!target || !newsMain.contains(target)) return;
  if (mobileNews.matches) {
    if (target.style.display === "none") return;
    document.body.classList.add("news-open");
    behavior = "instant";
  }

  if (target.getClientRects().length === 0) return;

  const token = ++navigationToken;

  isNavigating = true;

  document.querySelector("#news-blocks").classList.add("active");
  document.querySelector("#news-main").classList.add("active");

  // 클릭한 프로젝트를 즉시 활성화
  setActiveProject(identifier);

  // 이동할 프로젝트 이전의 이미지까지 로딩
  const mains = newsMain.querySelectorAll(".main");
  const images = [];

  for (const main of mains) {

    if (main.getClientRects().length === 0) continue;

    loadImagesIn(main);

    images.push(...main.querySelectorAll("img"));

    if (main === target) break;
  }

  function alignTarget() {
    const top = newsMain.scrollTop + target.getBoundingClientRect().top
      - getNewsContentTop(newsMain);
    scrollPanel(newsMain, { top, behavior });
  }

  // 모바일에서는 즉시 이동하고 사용자가 스크롤하면 위치 보정을 중단한다.
  const cancelEvents = ["touchstart", "wheel", "pointerdown"];
  function stopListening() {
    cancelEvents.forEach(type => newsMain.removeEventListener(type, cancelAlignment));
  }
  function cancelAlignment() {
    stopListening();
    if (token !== navigationToken) return;
    navigationToken++;
    isNavigating = false;
  }
  if (mobileNews.matches) {
    alignTarget();
    cancelEvents.forEach(type => {
      newsMain.addEventListener(type, cancelAlignment, { passive: true });
    });
  }

  // Older Safari may not support decode(). A failed image must not block navigation.
  await Promise.all(images.map(img => {
    if (img.decode) return img.decode().catch(() => {});
    if (img.complete) return;
    return new Promise(resolve => {
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", resolve, { once: true });
    });
  }));

  stopListening();
  // 다른 프로젝트를 클릭했다면 이전 이동 취소
  if (token !== navigationToken) return;

  alignTarget();

  // 스크롤이 완료될 때까지 active 상태 유지
  let previousTop = newsMain.scrollTop;
  let stableFrames = 0;

  function checkScroll() {

    if (token !== navigationToken) return;

    const currentTop = newsMain.scrollTop;

    if (Math.abs(currentTop - previousTop) < 0.5) {
      stableFrames++;
    } else {
      stableFrames = 0;
    }

    previousTop = currentTop;

    if (stableFrames >= 10) {
      isNavigating = false;
      setActiveProject(identifier);
      return;
    }

    requestAnimationFrame(checkScroll);
  }

  requestAnimationFrame(checkScroll);
}

function setActiveProject(identifier) {

  document.querySelectorAll(".block").forEach(block => {

    block.classList.toggle(
      "active",
      block.dataset.identifier === identifier
    );

  });

}

function goToHash() {

  const { filter, id } = parseHashParams();

  const activeFilter =
    filter || localStorage.getItem("activeFilter") || "all";

  filterSender(activeFilter, id);

  if (!id) return;

  openProject(id, "instant");

}

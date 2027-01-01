const zoom = document.getElementById("media-zoom");
prepareImageDialog(zoom);
const preview = zoom.querySelector("img");
zoom.addEventListener("click", () => zoom.close());
zoom.addEventListener("close", () => preview.removeAttribute("src"));

function enableGallery(gallery, title) {
  gallery.tabIndex = 0;
  gallery.querySelectorAll("img").forEach((img, index) => {
    img.draggable = false;
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-haspopup", "dialog");
    const figure = img.closest("figure");
    const caption = figure && figure.querySelector("figcaption");
    img.alt = img.alt || (caption && caption.textContent) || title + " " + (index + 1);
  });

  gallery.addEventListener("wheel", event => {
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? gallery.clientWidth : 1;
    const delta = event.deltaY * unit;
    const end = gallery.scrollWidth - gallery.clientWidth;
    if (delta > 0 ? gallery.scrollLeft >= end - 1 : gallery.scrollLeft <= 0) return;
    event.preventDefault();
    gallery.scrollLeft += delta;
  }, { passive: false });

  // Native touch scrolling, pointer dragging for mouse and pen.
  let drag = null;
  let moved = false;
  gallery.addEventListener("pointerdown", event => {
    moved = false;
    if (event.pointerType === "touch" || event.button !== 0 || event.target.closest("a, video")) return;
    drag = { id: event.pointerId, x: event.clientX, left: gallery.scrollLeft };
  });
  gallery.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId || !(event.buttons & 1)) return;
    const dx = event.clientX - drag.x;
    if (!moved && Math.abs(dx) < 5) return;
    if (!moved) {
      moved = true;
      gallery.setPointerCapture(event.pointerId);
      gallery.classList.add("dragging");
    }
    gallery.scrollLeft = drag.left - dx;
  });
  function finish(event) {
    if (!drag || event.pointerId !== drag.id) return;
    drag = null;
    gallery.classList.remove("dragging");
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    gallery.addEventListener(type, finish);
  }

  function enlarge(event) {
    const img = event.target.closest("img");
    if (!img) return;
    event.preventDefault();
    if (event.type === "click" && moved && event.detail) return;
    preview.src = img.currentSrc || img.src;
    // preview.alt = img.alt;
    img.focus({ preventScroll: true });
    zoom.showModal();
  }
  gallery.addEventListener("click", enlarge);
  gallery.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") enlarge(event);
  });
}

function renderBio(rows) {
  const bio = document.querySelector("#about-bio");
  bio.textContent = "";
  for (const row of rows) {
    const text = document.createElement("div");
    text.className = "bio";
    for (const line of (row.Bio || "").split(/\r?\n/)) {
      if (!line.trim()) continue;
      const paragraph = document.createElement("p");
      paragraph.textContent = line.trim();
      text.appendChild(paragraph);
    }
    const contact = document.createElement("div");
    contact.innerHTML = row.Contact || "";
    bio.append(text, contact);
    if (row.Info && row.Info.trim()) {
      const info = document.createElement("div");
      info.className = "bio-info";
      info.innerHTML = row.Info.trim();
      bio.appendChild(info);
    }
  }
}

let galleryId = 0;
function addMore(listItem, item) {
  const html = item.More && item.More.trim();
  if (!html) return;
  const template = document.createElement("template");
  template.innerHTML = html;
  if (!template.content.querySelector("img, video")) return;

  listItem.classList.add("has-more");
  const more = document.createElement("div");
  more.className = "more";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "more-toggle";
  button.setAttribute("aria-label", "More media — " + item.Title);
  button.setAttribute("aria-expanded", "false");
  const icon = document.createElement("span");
  icon.className = "material-symbols-outlined";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "arrow_drop_down";
  button.appendChild(icon);

  const gallery = document.createElement("div");
  gallery.className = "more-media";
  gallery.id = "more-media-" + ++galleryId;
  gallery.hidden = true;
  button.setAttribute("aria-controls", gallery.id);
  button.addEventListener("click", () => {
    const open = gallery.hidden;
    if (open && !gallery.childElementCount) {
      gallery.appendChild(template.content);
      enableGallery(gallery, item.Title);
    }
    if (!open) gallery.querySelectorAll("video").forEach(video => video.pause());
    gallery.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    icon.textContent = open ? "arrow_drop_up" : "arrow_drop_down";
  });
  more.append(button, gallery);
  listItem.appendChild(more);
  let draggedText = false;
  listItem.addEventListener("pointerdown", event => {
    draggedText = false;
    if (event.button !== 0 || event.target.closest("a, button, .more-media")) return;

    const endEvents = ["pointerup", "pointercancel", "blur", "dragend", "pointerdown"];
    const options = { capture: true };
    function trackSelection() {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && listItem.contains(selection.anchorNode)) {
        draggedText = true;
        listItem.classList.add("selecting-text");
      }
    }
    function finish() {
      trackSelection();
      listItem.classList.remove("selecting-text");
      document.removeEventListener("selectionchange", trackSelection, options);
      endEvents.forEach(type => window.removeEventListener(type, finish, options));
    }
    document.addEventListener("selectionchange", trackSelection, options);
    for (const type of endEvents) {
      window.addEventListener(type, finish, options);
    }
  });
  listItem.addEventListener("click", event => {
    if (draggedText && event.detail) return;
    if (event.defaultPrevented || event.target.closest("a, button, .more-media")) return;
    button.click();
  });
}

if (document.fonts && document.fonts.load) document.fonts.load('24px "Material Symbols Outlined"').then(faces => {
  if (faces.length) document.documentElement.classList.add("symbols-ready");
}).catch(() => { /* CSS fallback */ });

const relatedTypes = [
  ["Related_Work", "work", "Ⓦ"],
  ["Related_News", "news", "Ⓝ"],
  ["Related_Gifts", "gifts", "Ⓖ"]
];

function addRelated(listItem, item) {
  const related = document.createElement("div");
  related.className = "related";
  for (const [field, section, symbol] of relatedTypes) {
    for (const value of item[field] || []) {
      const id = value.trim().replace(/^#/, "");
      if (!id) continue;
      const link = document.createElement("a");
      link.className = "related-" + section;
      link.href = "../" + section + "/#" + id;
      link.textContent = symbol;
      link.title = field.slice(8) + " — " + id;
      link.setAttribute("aria-label", link.title);
      related.appendChild(link);
    }
  }
  if (related.childElementCount) listItem.appendChild(related);
}

function expandThumbnailItem(listItem) {
  const toggle = listItem.querySelector(".more-toggle");
  if (toggle && toggle.getAttribute("aria-expanded") === "false") toggle.click();
}

function scrollAboutToItem(item, behavior = "instant") {
  const container = item.closest(".c-about");
  if (!container) return;

  const top = container.scrollTop + item.getBoundingClientRect().top
    - container.getBoundingClientRect().top - container.clientTop;
  scrollPanel(container, { top, behavior });
}

function addThumbnail(container, listItem, item) {
  const src = item.Thumbnail && item.Thumbnail.trim();
  if (!src) return;

  const thumbnail = document.createElement("div");
  thumbnail.className = "thumbnail";
  const image = document.createElement("img");
  image.className = "thumbnail-img";
  image.src = src;
  image.alt = item.Title || "View details";

  listItem.id = "about-item-" + (container.childElementCount + 1);
  const link = document.createElement("a");
  link.href = "#" + listItem.id;
  link.appendChild(image);
  thumbnail.appendChild(link);

  link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.href);
    expandThumbnailItem(listItem);
    const mobile = window.matchMedia("only screen and (max-width:600px)").matches;
    scrollAboutToItem(listItem, mobile ? "instant" : "smooth");
  });
  container.appendChild(thumbnail);
}

async function loadJson() {
  // const data = await fetch("https://script.google.com/macros/s/AKfycbwK-xEObAPRZtdxnNMkioHgLiYB9hAzIez3DRl-NPTFbUpJgM3XKcKpGJrpHl1RXRTxYg/exec")
  const data = await fetch("./about.json")
  .then(res => res.json());

  renderBio(data.Bio || []);
  const aboutCv = document.querySelector("#about-cv");
  aboutCv.innerHTML = "";
  const thumbnailCol = document.getElementById("c-thumbnails");
  const thumbnailGrid = document.createElement("div");
  thumbnailGrid.className = "thumbnails";
  thumbnailCol.textContent = "";
  thumbnailCol.appendChild(thumbnailGrid);

  const fragment = document.createDocumentFragment();
  Object.entries(data).forEach(([objectName, items]) => {

    if (objectName === "Bio") return;
    const cv = document.createElement("div");
    cv.classList.add("cv");

    const cvHeader = document.createElement("div");
    cvHeader.classList.add("cv-header");

    const cvHeaderName = document.createElement("h3");
    cvHeaderName.classList.add("cv-header-name");
    cvHeaderName.textContent = objectName.replace(/_/g, " ");

    // const cvHeaderBg = document.createElement("div");
    // cvHeaderBg.classList.add("cv-header-bg");

    // const cvHeadeBlur = document.createElement("div");
    // cvHeadeBlur.classList.add("cv-header-blur");

    const hr = document.createElement("hr");

    cv.appendChild(cvHeader);
    cvHeader.appendChild(cvHeaderName);
    // cvHeader.appendChild(cvHeaderBg);
    // cvHeader.appendChild(cvHeadeBlur);
    cvHeader.appendChild(hr);

    // ------------------------------------------------
    const cvList = document.createElement("div");
    cvList.classList.add("cv-list");

    items.forEach(item => {

      const listItem = document.createElement("div");
      listItem.classList.add("list-item");
      addRelated(listItem, item);

      const info = document.createElement("div");
      info.classList.add("info");
      
      const infoText = document.createElement("div");
      infoText.classList.add("info-text");

      // Keep single values directly in the row.
      const semesterValue = item.Semeter || item.Semester;
      let dateParent = listItem;
      if (item.Year && semesterValue) {
        dateParent = document.createElement("div");
        dateParent.className = "year-semester";
        listItem.appendChild(dateParent);
      }

      if (item.Year) {
        const year = document.createElement("div");
        year.className = "year";
        year.innerHTML = item.Year;
        dateParent.appendChild(year);
      }

      if (semesterValue) {
        const semester = document.createElement("div");
        semester.className = "semester";
        semester.innerHTML = semesterValue;
        dateParent.appendChild(semester);
      }

      // Col2: Title + a --------------------------------------------
      const subs = [];
      if (item.Location) subs.push(item.Location);

      const title = item.Title || "";
      if (title) {
        let titleSelected = title;
        if (subs.length > 0) {
          titleSelected += ` — ${subs.join(" | ")}`;
        }
        info.appendChild(infoText);
        infoText.innerHTML = titleSelected;
      }

      // Col2: Website ------------------------------------------------
      if (item.Website) {
        const website = document.createElement("a");
        website.classList.add("website");

        const url = item.Website.startsWith("http")
          ? item.Website
          : `https://${item.Website}`;
        website.href = url;
        website.target = "_blank";
        website.textContent = item.Website;
        infoText.appendChild(website);
      }

      listItem.appendChild(info);
      addMore(listItem, item);
      addThumbnail(thumbnailGrid, listItem, item);
      cvList.appendChild(listItem);
      
    });

    cv.appendChild(cvList);
    // ------------------------------------------------

    fragment.appendChild(cv);
  });

  aboutCv.appendChild(fragment);

  const target = document.getElementById(location.hash.slice(1));
  if (target && target.id.startsWith("about-item-") && aboutCv.contains(target)) {
    expandThumbnailItem(target);
    scrollAboutToItem(target);
  }
}


loadJson();

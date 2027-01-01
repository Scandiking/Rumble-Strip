"use strict";

// Dropdown lists in Office. Firefox draws the open list itself and cannot animate it, so this
// shows our own instead. The real one keeps the value, and is used as it is in the other looks
// and when the computer is set to less movement. moves() and make() are in options.js.

let menu = null; // { list, select, active, close }

function openMenu(select) {
  const list = make("div", "", { className: "menu", tabIndex: -1, popover: "manual" });
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", select.getAttribute("aria-label") || select.closest("label")?.firstChild?.textContent.trim() || "Choose");
  const items = [...select.options].map((option, index) => {
    const item = make("div", option.text, { id: `menu-${index}` });
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", String(option.selected));
    item.addEventListener("pointermove", () => activate(index, false));
    item.addEventListener("click", () => choose(index));
    return item;
  });
  list.append(...items);

  let active = 0;
  function activate(index, scroll = true) {
    active = Math.max(0, Math.min(items.length - 1, index));
    items.forEach((item, number) => item.classList.toggle("active", number === active));
    list.setAttribute("aria-activedescendant", items[active].id);
    if (scroll) items[active].scrollIntoView({ block: "nearest" });
  }
  function close(focus = true) {
    if (menu?.list !== list) return;
    menu = null;
    select.classList.remove("open");
    removeEventListener("scroll", leave, true);
    removeEventListener("resize", leave);
    if (focus) select.focus({ preventScroll: true });
    list.style.pointerEvents = "none";
    list.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: "forwards" }).finished.finally(() => list.remove());
  }
  function choose(index) {
    const changed = select.selectedIndex !== index;
    close();
    if (!changed) return;
    select.selectedIndex = index;
    for (const type of ["input", "change"]) select.dispatchEvent(new Event(type, { bubbles: true }));
  }
  // The page moved away under the list
  function leave(event) { if (event.target !== list) close(false); }

  let typed = "";
  let forget = 0;
  list.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey) return;
    const to = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: items.length - 1, PageDown: active + 8, PageUp: active - 8 }[event.key];
    if (event.key === "Tab") return close(); // and on to the next field
    if (to !== undefined && !event.altKey) activate(to);
    else if (event.key === "Enter" || (event.key === " " && !typed)) choose(active);
    else if (event.key === "Escape" || event.altKey) close();
    else if (event.key.length === 1) {
      clearTimeout(forget);
      forget = setTimeout(() => { typed = ""; }, 700);
      typed += event.key.toLowerCase();
      const hit = items.findIndex((item) => item.textContent.toLowerCase().startsWith(typed));
      if (hit >= 0) activate(hit);
    } else return;
    event.preventDefault();
  });
  list.addEventListener("focusout", () => close(false));

  document.body.append(list);
  list.showPopover();
  // Below the field, or above it if there is more room there
  const box = select.getBoundingClientRect();
  const height = list.offsetHeight;
  const up = box.bottom + 4 + height > innerHeight && box.top > innerHeight - box.bottom;
  const room = (up ? box.top : innerHeight - box.bottom) - 12;
  Object.assign(list.style, { left: `${box.left}px`, minWidth: `${box.width}px`, maxHeight: `${room}px`, top: `${up ? box.top - 4 - Math.min(height, room) : box.bottom + 4}px` });
  select.classList.add("open");
  menu = { list, select, close };
  activate(select.selectedIndex);
  list.focus({ preventScroll: true });
  list.animate([{ opacity: 0, translate: `0 ${up ? 8 : -8}px` }, { opacity: 1, translate: "0 0" }], MOVE);
  addEventListener("scroll", leave, true);
  addEventListener("resize", leave);
}

document.addEventListener("mousedown", (event) => {
  const select = event.target.closest?.("select");
  if (menu && !menu.list.contains(event.target)) {
    const same = menu.select === select;
    menu.close(same);
    if (same) return event.preventDefault(); // a second click closes it
  }
  if (!select || select.disabled || event.button !== 0 || !moves()) return;
  event.preventDefault();
  openMenu(select);
});
document.addEventListener("keydown", (event) => {
  if (!event.target.matches?.("select") || event.ctrlKey || event.metaKey || !moves()) return;
  const opens = ["Enter", " ", "F4"].includes(event.key) || (event.altKey && ["ArrowDown", "ArrowUp"].includes(event.key));
  if (!opens) return;
  event.preventDefault();
  openMenu(event.target);
});

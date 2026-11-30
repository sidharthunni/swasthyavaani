/**
 * custom_select.js
 * In-DOM Custom Dropdown Enhancer for Ekalavya Web Suites.
 *
 * Native HTML <select> elements render options using OS-level popup windows
 * outside the browser's DOM canvas, so tab-level screen recorders cannot capture them.
 * This module replaces <select> menus with body-portaled in-DOM menus positioned via
 * getBoundingClientRect() so they are never clipped by overflow:hidden parents and
 * are always visible in screen recordings.
 */

(function () {
  "use strict";

  const activeMenus = [];

  function closeAllMenus(exceptMenu) {
    activeMenus.forEach((entry) => {
      if (entry.menu !== exceptMenu) {
        entry.menu.style.display = "none";
        entry.trigger.setAttribute("aria-expanded", "false");
        entry.wrapper.classList.remove("open");
      }
    });
  }

  function positionMenu(trigger, menu) {
    const rect = trigger.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, 220);
    const maxH = 260;

    menu.style.position = "fixed";
    menu.style.minWidth = menuWidth + "px";
    menu.style.maxHeight = maxH + "px";
    menu.style.zIndex = "99999";

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - menuWidth - 12);
    }

    const spaceBelow = window.innerHeight - rect.bottom - 12;
    let top = rect.bottom + 4;
    if (spaceBelow < 160 && rect.top > spaceBelow) {
      const actualH = Math.min(maxH, menu.scrollHeight || maxH);
      top = Math.max(12, rect.top - actualH - 4);
    }

    menu.style.left = left + "px";
    menu.style.top = top + "px";
  }

  function enhanceSelect(selectEl) {
    if (!selectEl || selectEl.dataset.customized === "true") return;
    selectEl.dataset.customized = "true";

    const wrapper = document.createElement("div");
    wrapper.className = "custom-select-wrapper";
    wrapper.style.position = "relative";
    wrapper.style.display = "inline-block";
    wrapper.style.verticalAlign = "middle";

    selectEl.style.display = "none";
    selectEl.parentNode.insertBefore(wrapper, selectEl);
    wrapper.appendChild(selectEl);

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "custom-select-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");

    const updateTriggerText = () => {
      const selectedOption = selectEl.options[selectEl.selectedIndex];
      const labelText = selectedOption
        ? selectedOption.text
        : selectEl.getAttribute("aria-label") || "Select";
      trigger.textContent = "";
      const spanLabel = document.createElement("span");
      spanLabel.className = "cst-label";
      spanLabel.textContent = labelText;
      const spanArrow = document.createElement("span");
      spanArrow.className = "cst-arrow";
      spanArrow.innerHTML = "&#9662;";
      trigger.appendChild(spanLabel);
      trigger.appendChild(spanArrow);
    };
    updateTriggerText();
    wrapper.appendChild(trigger);

    // Portal menu directly to document.body so overflow:hidden parents never clip it
    const menu = document.createElement("div");
    menu.className = "custom-select-menu";
    menu.setAttribute("role", "listbox");
    menu.style.display = "none";
    document.body.appendChild(menu);

    const entry = { wrapper, trigger, menu };
    activeMenus.push(entry);

    function appendOptionItem(opt) {
      const item = document.createElement("div");
      item.className = "custom-select-item" + (opt.selected ? " selected" : "");
      item.textContent = opt.text;
      item.dataset.value = opt.value;
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", opt.selected ? "true" : "false");

      item.addEventListener("click", (e) => {
        e.stopPropagation();
        selectEl.value = opt.value;
        selectEl.dispatchEvent(new Event("change", { bubbles: true }));
        closeMenu();
        updateTriggerText();
        buildMenu();
      });

      menu.appendChild(item);
    }

    function buildMenu() {
      menu.innerHTML = "";
      Array.from(selectEl.children).forEach((child) => {
        if (child.tagName === "OPTGROUP") {
          const groupLabel = document.createElement("div");
          groupLabel.className = "custom-select-group-header";
          groupLabel.textContent = child.label;
          menu.appendChild(groupLabel);
          Array.from(child.children).forEach(appendOptionItem);
        } else if (child.tagName === "OPTION") {
          appendOptionItem(child);
        }
      });
    }

    function openMenu() {
      closeAllMenus(menu);
      buildMenu();
      menu.style.display = "block";
      positionMenu(trigger, menu);
      trigger.setAttribute("aria-expanded", "true");
      wrapper.classList.add("open");
    }

    function closeMenu() {
      menu.style.display = "none";
      trigger.setAttribute("aria-expanded", "false");
      wrapper.classList.remove("open");
    }

    buildMenu();

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menu.style.display === "block") {
        closeMenu();
      } else {
        openMenu();
      }
    });

    selectEl.addEventListener("change", () => {
      updateTriggerText();
      buildMenu();
    });

    // Intercept programmatic selectEl.value = ... assignments so trigger stays in sync
    const nativeValueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
    if (nativeValueDesc && nativeValueDesc.set && nativeValueDesc.get) {
      Object.defineProperty(selectEl, "value", {
        get: function () {
          return nativeValueDesc.get.call(this);
        },
        set: function (val) {
          nativeValueDesc.set.call(this, val);
          updateTriggerText();
          buildMenu();
        },
        configurable: true
      });
    }

    // Re-sync when options are populated dynamically (e.g. populateLanguageSelect)
    const observer = new MutationObserver(() => {
      updateTriggerText();
      buildMenu();
    });
    observer.observe(selectEl, { childList: true, subtree: true, attributes: true });
  }

  document.addEventListener("click", () => closeAllMenus(null));
  window.addEventListener("resize", () => closeAllMenus(null));
  window.addEventListener(
    "scroll",
    (e) => {
      if (e.target && e.target.classList && e.target.classList.contains("custom-select-menu")) {
        return;
      }
      closeAllMenus(null);
    },
    true
  );

  window.enhanceAllSelects = function () {
    document.querySelectorAll("select").forEach(enhanceSelect);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", window.enhanceAllSelects);
  } else {
    window.enhanceAllSelects();
  }
})();

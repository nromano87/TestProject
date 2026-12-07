import { uploadFile } from "./upload.ts";
import { deletePath } from "./delete.ts";
import { copyPath, hasCopiedItem, pasteInto } from "./copy.ts";

const options = ["Upload here", "Upload folder here", "Download", "Copy", "Paste", "Delete"];

export function closeKebabMenus() {
    document.querySelectorAll("[data-kebab-menu]").forEach(menu => {
        (menu as HTMLElement).hidden = true;
        (menu.previousElementSibling as HTMLElement)?.setAttribute("aria-expanded", "false");
        (menu.parentElement as HTMLElement).style.zIndex = "";
    });
}

export function appendKebabMenu(item: HTMLElement, isDirectory: boolean, labels = options) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "⋮";
    button.setAttribute("aria-label", "Options");
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    button.style.marginLeft = "auto";
    button.style.flexShrink = "0";
    button.style.border = "none";
    button.style.background = "transparent";
    button.style.color = "inherit";
    button.style.cursor = "pointer";
    button.style.fontSize = "20px";
    button.style.lineHeight = "1";
    button.style.padding = "4px 10px";

    const menu = document.createElement("ul");
    menu.dataset.kebabMenu = "";
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    menu.style.position = "absolute";
    menu.style.right = "8px";
    menu.style.top = "36px";
    menu.style.margin = "0";
    menu.style.padding = "4px 0";
    menu.style.listStyle = "none";
    menu.style.background = "white";
    menu.style.border = "1px solid #d0d0d0";
    menu.style.borderRadius = "4px";
    menu.style.boxShadow = "0 2px 8px rgba(0,0,0,0.15)";
    menu.style.minWidth = "140px";
    menu.style.zIndex = "1";

    for (const label of labels) {
        if ((label === "Upload here" || label === "Upload folder here" || label === "Paste") && !isDirectory) {
            continue;
        }

        if (label === "Paste" && !hasCopiedItem()) {
            continue;
        }

        const option = document.createElement("li");
        option.setAttribute("role", "none");
        const action = document.createElement("button");
        action.type = "button";
        action.textContent = label;
        action.setAttribute("role", "menuitem");
        action.style.display = "block";
        action.style.width = "100%";
        action.style.textAlign = "left";
        action.style.border = "none";
        action.style.background = "transparent";
        action.style.padding = "8px 12px";
        action.style.cursor = "pointer";
        action.style.font = "inherit";
        action.addEventListener("mouseenter", () => {
            action.style.background = "#f0f0f0";
        });
        action.addEventListener("mouseleave", () => {
            action.style.background = "transparent";
        });
        action.addEventListener("click", event => {
            event.stopPropagation();
            closeKebabMenus();

            if (label === "Download") {
                const path = item.parentElement?.dataset.path;
                const link = document.createElement("a");

                link.href = `/api/download?path=${encodeURIComponent(path || "")}`;
                link.download = "";
                link.click();
            }

            if (label === "Upload here") {
                uploadFile(item.parentElement?.dataset.path || "", false);
            }

            if (label === "Upload folder here") {
                uploadFile(item.parentElement?.dataset.path || "", true);
            }

            if (label === "Delete") {
                deletePath(item.parentElement?.dataset.path || "");
            }

            if (label === "Copy") {
                copyPath(item.parentElement?.dataset.path || "");
            }

            if (label === "Paste") {
                pasteInto(item.parentElement?.dataset.path || "");
            }
        });
        option.append(action);
        menu.append(option);
    }

    button.addEventListener("click", event => {
        event.stopPropagation();
        const willOpen = menu.hidden;
        closeKebabMenus();
        menu.hidden = !willOpen;
        button.setAttribute("aria-expanded", String(willOpen));
        item.style.zIndex = willOpen ? "2" : "";
    });

    item.style.position = "relative";
    item.append(button, menu);
}

document.addEventListener("click", closeKebabMenus);
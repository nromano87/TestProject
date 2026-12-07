import { appendKebabMenu, closeKebabMenus } from "./kebabMenu.ts";
import { moveItem } from "./move.ts";

export const list = document.querySelector("main ul");

const browser = document.querySelector("main");

browser?.addEventListener("dragover", event => {
    event.preventDefault();
});

browser?.addEventListener("drop", event => {
    const source = event.dataTransfer?.getData("text/plain");

    if (!source) return;

    moveItem(source, "");
})

const summary = document.querySelector("main p");

function stripeRows() {
    list?.querySelectorAll("li > div").forEach((row, index) => {
        (row as HTMLElement).style.backgroundColor = index % 2 === 0 ? "#f0f0f0" : "white";
    });
}

function rememberOpenFolders() {
    const params = new URLSearchParams();
    const currentQuery = new URLSearchParams(location.search).get("q");

    if (currentQuery) {
        params.set("q", currentQuery);
    } else {
        params.delete("q");
    }

    list?.querySelectorAll("li").forEach(item => {
        if (!item.dataset.path) return;

        if (item.querySelector(":scope > ul")) {
            params.append("open", item.dataset.path)
        }
    });

    const query = params.toString();
    
    history.replaceState(null, "", query ? `${location.pathname}?${query}` : location.pathname);
}

export function openFolder(item: HTMLElement) {
    const row = item.querySelector(":scope > div");
    const caret = row?.querySelector("span");

    if ((item.querySelector(":scope > ul") || (row as HTMLElement)?.dataset.loading === "true")) {
        return Promise.resolve();
    }

    (row as HTMLElement).dataset.loading = "true";

    return fetch(`api?path=${encodeURIComponent(item.dataset.path || "")}`)
        .then(response => response.json())
        .then(data => {
            const nestedList = document.createElement("ul");

            nestedList.style.listStyle = "none";
            nestedList.style.margin = "0";
            nestedList.style.paddingLeft = "24px";

            data.entries.forEach((child: any) => {
                appendEntry(nestedList, child, item.dataset.path || "");
            });

            item.append(nestedList);
            (caret as HTMLElement).style.transform = "rotate(90deg)";
            stripeRows();
            rememberOpenFolders();
        })
        .finally(() => {
            (row as HTMLElement).dataset.loading = "false";
        })
}

export function restoreOpenFolders() {
    const paths = new URLSearchParams(location.search).getAll("open");
    paths.forEach(path => {
        path.split("/").slice(0, -1).forEach((_, index, parts) => {
            paths.push(parts.slice(0, index + 1).join("/"));
        });
    });

    const ordered = [...new Set(paths)].sort((a, b) => a.split("/").length - b.split("/").length);

    return ordered.reduce((previous, path) => {
        return previous.then(() => {
            const item = list?.querySelector(`li[data-path="${CSS.escape(path)}"]`);

            if (!item) return;

            return openFolder(item as HTMLElement);
        });
    }, Promise.resolve());
}

function appendEntry(parentList: HTMLElement, entry: any, parentPath: string) {
    const item = document.createElement("li");

    item.dataset.path = parentPath ? `${parentPath}/${entry.name}` : entry.name;

    const row = document.createElement("div");

    row.style.display = "flex";
    row.style.alignItems = "center";
    row.style.height = "40px";
    row.style.paddingLeft = "8px";

    if (entry.isDirectory) {
        const caret = document.createElement("span");
        caret.textContent = "▸";
        caret.style.display = "inline-block";
        caret.style.transition = "transform 0.3s ease-in-out";
        caret.style.marginRight = "8px";
        row.append(caret, `📁 ${entry.name}`);
        row.style.cursor = "pointer";
        row.addEventListener("click", event => {
            event.stopPropagation();
            closeKebabMenus();

            const nested = item.querySelector(":scope > ul");

            if (nested) {
                nested.remove();
                caret.style.transform = "rotate(0deg)";
                stripeRows();
                rememberOpenFolders();
                return;
            }
            
            openFolder(item);
        });
    } else row.textContent = entry.name;

    row.draggable = true;
    row.addEventListener("dragstart", event => {
        event.stopPropagation();
        event.dataTransfer?.setData("text/plain", item.dataset.path || "");
        (event.dataTransfer as DataTransfer).effectAllowed = "move";
    });

    if (entry.isDirectory) {
        row.addEventListener("dragover", event => {
            event.preventDefault();
            event.stopPropagation();
            row.style.outline = "2px solid #888";
        });

        row.addEventListener("dragleave", event => {
            row.style.outline = "";
        });

        row.addEventListener("drop", event => {
            event.preventDefault();
            event.stopPropagation();
            row.style.outline = "";
            moveItem(event.dataTransfer?.getData("text/plain") || "", item.dataset.path || "");
        });
    } else {
        row.addEventListener("dragover", event => {
            event.preventDefault();
            event.stopPropagation();
        });

        row.addEventListener("drop", event => {
            event.preventDefault();
            event.stopPropagation();
        });
    }
    
    appendKebabMenu(row, entry.isDirectory);
    item.append(row);
    parentList.append(item);
}

function createRootRow(name: string) {
    const item = document.createElement("li");

    item.dataset.path = "";
    
    const row = document.createElement("div");

    row.style.display = "flex";
    row.style.alignItems = "center";
    row.style.height = "40px";
    row.style.paddingLeft = "8px";

    const caret = document.createElement("span");

    caret.textContent = "▸";
    caret.style.display = "inline-block";
    caret.style.transition = "transform 0.3s ease-in-out";
    caret.style.transform = "rotate(90deg)";
    caret.style.marginRight = "8px";
    row.append(`📁 ${name}`);
    row.style.cursor = "pointer";

    row.addEventListener("dragover", event => {
        event.preventDefault();
        event.stopPropagation();
        row.style.outline = "2px solid #888";
    });

    row.addEventListener("dragleave", event => {
        row.style.outline = "";
    });

    row.addEventListener("drop", event => {
        event.preventDefault();
        event.stopPropagation();
        row.style.outline = "";
        moveItem(event.dataTransfer?.getData("text/plain") || "", "");
    });

    appendKebabMenu(row, true, ["Upload here", "Upload folder here", "Download", "Paste"]);

    const nested = document.createElement("ul");
    
    nested.style.listStyle = "none";
    nested.style.margin = "0";
    nested.style.paddingLeft = "24px";
    item.append(row, nested);
    list?.append(item);

    return nested;
}

export function render(data: any) {
    list?.replaceChildren();

    const parentList = data.rootName ? createRootRow(data.rootName) : list;

    data.entries.forEach((entry: any) => {
        appendEntry(parentList as HTMLElement, entry, data.path);
    });

    stripeRows();

    (summary as HTMLElement).textContent = data.folderCount + ` folder${data.folderCount === 1 ? "" : "s"}, ` + data.fileCount + ` file${data.fileCount === 1 ? "" : "s"}, ` + data.totalSize + " bytes";
}
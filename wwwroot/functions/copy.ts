import { showBrowse, showSearch } from "./search.ts";

let copiedPath = "";

export function hasCopiedItem() {
    return copiedPath !== "";
}

function refresh() {
    const query = document.querySelector<HTMLInputElement>("#search")?.value.trim();

    return query ? showSearch(query) : showBrowse();
}

export function copyPath(path: string) {
    copiedPath = path;
    (document.querySelector("#paste") as HTMLButtonElement).hidden = false;

    return refresh();
}

export function pasteInto(destination: string) {
    if (!copiedPath) return;

    const params = new URLSearchParams();

    params.set("source", copiedPath);

    if (destination) {
        params.set("destination", destination);
    }

    return fetch(`/api/copy?${params.toString()}`, { method: "POST" })
        .then(async response => {
            if (!response.ok) {
                alert(await response.text());

                return;
            }
            
            return refresh();
        });
}

document.querySelector("#paste")?.addEventListener("click", () => {
    pasteInto("");
});
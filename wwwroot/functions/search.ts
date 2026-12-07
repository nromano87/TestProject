import { render, restoreOpenFolders, } from "./listing.ts";

let requestId = 0;

export function rememberQuery(query: string) {
    const params = new URLSearchParams(location.search);

    if (query) {
        params.set("q", query);
    } else {
        params.delete("q");
    }

    const next = params.toString();

    history.replaceState(null, "", next ? `${location.pathname}?${next}` : location.pathname);
}

export function showBrowse() {
    const id = ++requestId;
    return fetch("/api")
        .then(response => response.json())
        .then(data => {
            if (id !== requestId) return;
            render(data);
            return restoreOpenFolders();
        });
}

export function showSearch(query: string) {
    const id = ++requestId;

    return fetch("/api/search?q=" + encodeURIComponent(query))
        .then(response => response.json())
        .then(data => {
            if (id !== requestId) return;
            render(data);
        });
}

const searchBox = document.querySelector("#search");

searchBox?.addEventListener("input", () => {
    const query = (searchBox as HTMLInputElement).value.trim();

    rememberQuery(query);

    if (!query) {
        return showBrowse();
    }

    return showSearch(query);
});

const initialQuery = new URLSearchParams(location.search).get("q");

if (initialQuery) {
    (searchBox as HTMLInputElement).value = initialQuery;
    showSearch(initialQuery);
} else showBrowse();
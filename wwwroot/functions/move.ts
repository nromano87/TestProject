import { showBrowse, showSearch } from "./search.ts";

function refresh() {
    const query = document.querySelector<HTMLInputElement>("#search")?.value.trim();

    return query ? showSearch(query) : showBrowse();
}

function forgetMovedPath(path: string) {
    const params = new URLSearchParams(location.search);
    const remaining = params.getAll("open").filter(openPath => {
        return openPath !== path && !openPath.startsWith(`${path}/`);
    });

    params.delete("open");
    remaining.forEach(openPath => params.append("open", openPath));

    const next = params.toString();

    history.replaceState(null, "", next ? `${location.pathname}?${next}` : location.pathname);
}

export function moveItem(source: string, destination: string) {
    if (!source || source === destination) return;

    const params = new URLSearchParams();

    params.set("source", source);

    if (destination) {
        params.set("destination", destination);
    }

    return fetch(`/api/move?${params.toString()}`, { method: "POST" })
        .then(async response => {
            if (!response.ok) {
                alert(await response.text());

                return;
            }

            forgetMovedPath(source);

            return refresh();
        });
}
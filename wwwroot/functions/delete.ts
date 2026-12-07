import { showBrowse, showSearch } from "./search.ts";

function forgetDeletedPath(path: string) {
    const params = new URLSearchParams(location.search);
    const remaining = params.getAll("open").filter(openPath => {
        return openPath !== path && !openPath.startsWith(`${path}/`);
    });

    params.delete("open");
    remaining.forEach(openPath => params.append("open", openPath));

    const next = params.toString();

    history.replaceState(null, "", next ? `${location.pathname}?${next}` : location.pathname);
}

export function deletePath(path: string) {
    if (!confirm(`Delete ${path}?`)) return;

    fetch(`/api/delete?path=${encodeURIComponent(path)}`, { method: "DELETE" })
        .then(response => {
            if (!response.ok) {
                throw new Error("Failed to delete item");
            }

            forgetDeletedPath(path);

            const query = document.querySelector<HTMLInputElement>("#search")?.value.trim();

            if (query) {
                return showSearch(query);
            }

            return showBrowse();
        });
}
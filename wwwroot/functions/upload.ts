import { list, render, restoreOpenFolders, openFolder } from "./listing.ts";

const fileInput = document.createElement("input");

fileInput.type = "file";
fileInput.hidden = true;
document.body.append(fileInput);

export function uploadFile(folderPath: string, chooseDirectory: boolean) {
    fileInput.value = "";
    fileInput.webkitdirectory = chooseDirectory;
    fileInput.onchange = () => {
        const chosenFiles = [...(fileInput.files || [])];

        if (!chosenFiles.length) return;

        let pending = Promise.resolve();

        for (const chosenFile of chosenFiles) {
            pending = pending.then(() => {
                const body = new FormData();

                body.append("file", chosenFile);

                const relativePath = chooseDirectory ? chosenFile.webkitRelativePath : chosenFile.name;

                body.append("relativePath", relativePath);
                const query = folderPath ? `?path=${encodeURIComponent(folderPath)}` : "";

                return fetch(`/api/upload${query}`, { method: "POST", body })
                    .then(response => {
                        if (!response.ok) {
                            throw new Error("Failed to upload file");
                        }
                    })
            });
        }

        return pending.then(() => refreshAfterUpload(folderPath));
    };
    fileInput.click();
}

function refreshAfterUpload(folderPath: string) {
    if (!folderPath) {
        return fetch('/api')
            .then(response => response.json())
            .then(data => {
                render(data);
                return restoreOpenFolders();
            });
    }

    const item = list?.querySelector(`li[data-path="${CSS.escape(folderPath)}"]`);
    const nested = item?.querySelector(":scope > ul");

    if (nested) {
        nested.remove();
        (item?.querySelector(":scope > div span") as HTMLElement).style.transform = "rotate(0deg)";
    }

    return openFolder(item as HTMLElement);
}

document.querySelector<HTMLButtonElement>("#upload")?.addEventListener("click", () => {
    uploadFile("", false);
});

document.querySelector<HTMLButtonElement>("#upload-folder")?.addEventListener("click", () => {
    uploadFile("", true);
});
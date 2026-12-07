# File Explorer

A small web app for browsing, searching, uploading, copying, moving, and deleting files inside one folder on your machine.

## Software to install

Install both of these before you run the project:

1. **[.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)** — runs the web server.
2. **[Node.js](https://nodejs.org/)** (the current LTS release is fine) — the server uses Node to turn the TypeScript in `wwwroot/` into JavaScript when a page loads. npm is included with Node.js.

Check that both are on your PATH:

```bash
dotnet --version
node --version
```

`dotnet --version` should start with `8`.

## How to run

From the project folder:

```bash
npm install
dotnet run
```

`npm install` downloads the packages the TypeScript transpile step needs (`esbuild` and `typescript`).

`dotnet run` starts the site and opens it in your browser. The addresses are set in `Properties/launchSettings.json`:

- https://localhost:7146/index.html
- http://localhost:5120/index.html

Stop the server with Ctrl+C.

## How to change the home directory

The app only lists files inside one folder, called the home directory. That path is the `HomeDirectory` environment variable on the `TestProject` launch profile.

Open `Properties/launchSettings.json` and change this value:

```json
"environmentVariables": {
  "ASPNETCORE_ENVIRONMENT": "Development",
  "HomeDirectory": "/Users/natalie/Downloads/TestProject/sample-files"
}
```

Replace the path with the absolute path of the folder you want to browse. The folder has to exist. The sample data that ships with the project is in `sample-files`.

Save the file and start the app again with `dotnet run`. The new folder is used on the next start. The app will not start if `HomeDirectory` is missing.

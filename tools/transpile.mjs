import * as esbuild from "esbuild";
import fs from "fs";

const source = fs.readFileSync(process.argv[2], "utf8");
const result = await esbuild.transform(source, {
    loader: "ts",
    format: "esm",
    target: "es2022",
});

const javascript = result.code.replaceAll(
    /(["'])(\.[^"']+)\.ts\1/g,
    "$1$2.js$1"
);

process.stdout.write(javascript);

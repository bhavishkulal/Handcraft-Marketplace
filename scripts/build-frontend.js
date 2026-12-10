"use strict";

const fs = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const outputDirectory = path.join(projectRoot, "dist");
const configuredApiUrl = process.env.HANDMADE_HUB_API_URL;

if (!configuredApiUrl) {
    throw new Error("Set HANDMADE_HUB_API_URL to the deployed FastAPI URL before building.");
}

let apiUrl;
try {
    apiUrl = new URL(configuredApiUrl);
} catch (error) {
    throw new Error("HANDMADE_HUB_API_URL must be an absolute URL.");
}

if (apiUrl.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(apiUrl.hostname)) {
    throw new Error("Use HTTPS for the deployed FastAPI URL.");
}

fs.mkdirSync(outputDirectory, { recursive: true });

for (const entry of ["index.html", "css", "js", "images"]) {
    fs.cpSync(path.join(projectRoot, entry), path.join(outputDirectory, entry), { recursive: true });
}

fs.writeFileSync(
    path.join(outputDirectory, "js", "config.js"),
    "window.HANDMADE_HUB_API_URL = " + JSON.stringify(configuredApiUrl.replace(/\/+$/, "")) + ";\n"
);

"use strict";

const fs = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const outputDirectory = path.join(projectRoot, "dist");
const configuredApiUrl = (process.env.HANDMADE_HUB_API_URL || "").trim();

if (configuredApiUrl) {
    let apiUrl;
    try {
        apiUrl = new URL(configuredApiUrl);
    } catch {
        throw new Error("HANDMADE_HUB_API_URL must be an absolute URL.");
    }

    const isLocalApi = ["localhost", "127.0.0.1"].includes(apiUrl.hostname);
    if (apiUrl.protocol !== "https:" && !(isLocalApi && apiUrl.protocol === "http:")) {
        throw new Error("Use HTTPS for the deployed FastAPI URL.");
    }
}

fs.mkdirSync(outputDirectory, { recursive: true });

for (const entry of ["index.html", "css", "js", "images"]) {
    fs.cpSync(path.join(projectRoot, entry), path.join(outputDirectory, entry), { recursive: true });
}

fs.writeFileSync(
    path.join(outputDirectory, "js", "config.js"),
    "window.HANDMADE_HUB_API_URL = " + JSON.stringify(configuredApiUrl.replace(/\/+$/, "")) + ";\n"
);

import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { extractVenuePage } from "./extract-opening-hours.js";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const sourcesPath = path.join(projectRoot, "sources.json");
const sourceDirectory = path.join(projectRoot, "src");
const distDirectory = path.join(projectRoot, "dist");
const categories = ["gym", "ice", "swim"];

async function fetchWithRetry(url) {
  let lastError;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          "user-agent": "giska-data-refresh/1.0",
        },
        signal: AbortSignal.timeout(20_000),
      });

      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} for ${url}`);

        if (response.status === 429 || response.status >= 500) {
          lastError = error;
        } else {
          throw error;
        }
      } else {
        return response;
      }
    } catch (error) {
      lastError = error;
    }

    if (attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
    }
  }

  throw lastError;
}

async function fetchVenuePage(url) {
  const response = await fetchWithRetry(url);
  return response.text();
}

function validateSources(sources) {
  for (const category of categories) {
    if (!Array.isArray(sources[category]) || sources[category].length === 0) {
      throw new Error(`sources.json has no ${category} venues`);
    }
  }
}

async function createVenueData(sources) {
  const venues = {};

  for (const category of categories) {
    venues[category] = [];

    for (const [index, source] of sources[category].entries()) {
      const html = await fetchVenuePage(source.url);
      const extracted = extractVenuePage(
        html,
        source.url,
        source.allowMissingHours === true,
      );

      venues[category].push({
        key: `${category}-${index}`,
        id: source.url.match(/tprek:(\d+)/)?.[0],
        category,
        name: source.name,
        url: source.url,
        sourceId: extracted.sourceId,
        openingHoursText: extracted.openingHoursText,
        openingHoursAvailable: extracted.openingHoursText !== null,
      });

      process.stdout.write(`Updated ${category}: ${source.name}\n`);
    }
  }

  return {
    updatedAt: new Date().toISOString(),
    venues,
  };
}

async function copyStaticFiles(destination) {
  await copyFile(
    path.join(sourceDirectory, "index.html"),
    path.join(destination, "index.html"),
  );
  await copyFile(
    path.join(sourceDirectory, "app.js"),
    path.join(destination, "app.js"),
  );
  await copyFile(
    path.join(sourceDirectory, "selection.js"),
    path.join(destination, "selection.js"),
  );
  await copyFile(
    path.join(sourceDirectory, "styles.css"),
    path.join(destination, "styles.css"),
  );
}

async function build() {
  const sources = JSON.parse(await readFile(sourcesPath, "utf8"));
  validateSources(sources);

  const data = await createVenueData(sources);
  const temporaryDirectory = await mkdtemp(
    path.join(projectRoot, ".giska-build-"),
  );

  try {
    await mkdir(path.join(temporaryDirectory, "data"), { recursive: true });
    await copyStaticFiles(temporaryDirectory);
    await writeFile(
      path.join(temporaryDirectory, "data", "venues.json"),
      `${JSON.stringify(data, null, 2)}\n`,
    );

    await rm(distDirectory, { recursive: true, force: true });
    await rename(temporaryDirectory, distDirectory);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }

  process.stdout.write(`Built ${distDirectory}\n`);
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

const NEXT_DATA_PATTERN =
  /<script[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i;
const TIME_EXPRESSION =
  /\d{1,2}[.:]\d{2}\s*[-–—]\s*\d{1,2}[.:]\d{2}/u;

export function parseNextData(html) {
  const match = html.match(NEXT_DATA_PATTERN);

  if (!match) {
    throw new Error("Could not find __NEXT_DATA__");
  }

  try {
    return JSON.parse(match[1]);
  } catch (error) {
    throw new Error(`Could not parse __NEXT_DATA__: ${error.message}`);
  }
}

export function extractOpeningHoursText(pageData, allowMissingHours = false) {
  const venue = pageData?.props?.pageProps?.venue;

  if (!venue || !Array.isArray(venue.connections)) {
    throw new Error("Could not find venue connections in __NEXT_DATA__");
  }

  const openingHoursConnections = venue.connections.filter(
    (connection) => connection?.sectionType === "OPENING_HOURS",
  );

  if (openingHoursConnections.length === 0) {
    if (allowMissingHours) {
      return null;
    }

    throw new Error("Could not find an OPENING_HOURS connection");
  }

  const texts = openingHoursConnections.map((connection) => {
    if (typeof connection.name !== "string" || connection.name.trim() === "") {
      throw new Error("OPENING_HOURS connection has no text");
    }

    return connection.name;
  });
  const openingHoursText = texts.join("\n\n");

  if (!TIME_EXPRESSION.test(openingHoursText)) {
    throw new Error("OPENING_HOURS text does not contain a time range");
  }

  return openingHoursText;
}

export function extractVenuePage(html, sourceUrl, allowMissingHours = false) {
  const pageData = parseNextData(html);
  const venue = pageData?.props?.pageProps?.venue;
  const sourceId = sourceUrl.match(/tprek:(\d+)/)?.[1];
  const pageId = venue?.id?.match(/:(\d+)$/)?.[1];

  if (!sourceId || sourceId !== pageId) {
    throw new Error(
      `Venue identity mismatch: source ${sourceId ?? "missing"}, page ${
        pageId ?? "missing"
      }`,
    );
  }

  return {
    sourceId: venue.id,
    openingHoursText: extractOpeningHoursText(
      pageData,
      allowMissingHours,
    ),
  };
}

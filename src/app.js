import { getInitialVenue, getVenueById } from "./selection.js";

const categories = ["gym", "ice", "swim"];

function syncAddressBar(category, id) {
  const url = new URL(window.location.href);
  url.searchParams.set(category, id);
  window.history.replaceState(null, "", url.href);
}

function renderVenue(category, venue) {
  const output = document.querySelector(`#${category}-output`);
  const name = output.querySelector(".venue-name");
  const hours = output.querySelector(".opening-hours");
  const sourceLink = output.querySelector(".source-link");

  name.textContent = venue.name;
  hours.textContent =
    venue.openingHoursText ??
    "Aukioloaikaa ei ole saatavilla tällä lähdesivulla.";
  sourceLink.href = venue.url;
  output.hidden = false;
}

function populateSelect(category, venues) {
  const select = document.querySelector(`#${category}-select`);

  for (const venue of venues) {
    const option = document.createElement("option");
    option.value = venue.id;
    option.textContent = venue.name;
    select.append(option);
  }

  select.disabled = false;
  select.addEventListener("change", () => {
    const venue = getVenueById(
      window.giskaData.venues[category],
      select.value,
    );
    renderVenue(category, venue);
    syncAddressBar(category, venue.id);
  });
}

function formatUpdatedAt(value) {
  const date = new Date(value);

  if (Number.isNaN(date.valueOf())) {
    return "";
  }

  return new Intl.DateTimeFormat("fi-FI", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

async function initialize() {
  const status = document.querySelector("#status");

  try {
    const response = await fetch("./data/venues.json", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Aukiolotietojen lataus epäonnistui (${response.status})`);
    }

    const data = await response.json();
    window.giskaData = data;

    for (const category of categories) {
      const venues = data.venues[category];
      populateSelect(category, venues);
      const initialVenue = getInitialVenue(
        venues,
        window.location.search,
        category,
      );
      document.querySelector(`#${category}-select`).value = initialVenue.id;
      renderVenue(category, initialVenue);
      syncAddressBar(category, initialVenue.id);
    }

    const updatedAt = formatUpdatedAt(data.updatedAt);
    document.querySelector("#updated-at").textContent = updatedAt
      ? `Tietojen päivitys: ${updatedAt}`
      : "";
    status.hidden = true;
  } catch (error) {
    status.textContent = error.message;
  }
}

initialize();

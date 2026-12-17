export function getVenueById(venues, id) {
  return venues.find((venue) => venue.id === id);
}

export function getInitialVenue(venues, search, category) {
  const requestedId = new URLSearchParams(search).get(category);
  return getVenueById(venues, requestedId) ?? venues[0];
}

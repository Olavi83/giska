# Giska

A static web page for comparing opening-hours text from local Helsinki city gyms, ice rinks,
and swimming halls.

The source pages contain human-edited opening-hours text in different formats.
Giska deliberately preserves that text instead of interpreting it.

## How it works

- `sources.json` lists the source venues.
- `npm run build` fetches each venue page and extracts the `OPENING_HOURS`
  connection from its embedded `__NEXT_DATA__`.
- Multiple opening-hours connections are joined in source order.
- The generated `dist/data/venues.json` contains the original text verbatim.
- The browser loads that JSON and provides one dropdown for each category.
- URL parameters can select the initial venues:
  `?gym=tprek:40259&ice=tprek:41549&swim=tprek:41835`.
- Changing a dropdown updates its URL parameter, making the selection shareable.
- A GitHub Actions workflow rebuilds and deploys the static site daily.

If a source page cannot be fetched or its opening-hours structure changes,
the build fails and the previous successful deployment remains live.

## Commands

```sh
npm test
npm run build
```

The build requires Node.js 20 or newer and has no third-party dependencies.

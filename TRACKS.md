# VECR circuit data

The game builds all three courses offline in `grandCircuit` in `index.html`. The menu, race and timing displays use the playable route. Widths, scenery, corner markers and turn profiles are VECR adaptations. Sector distances are approximate.

## Monaco and Interlagos

The plans come from Tomislav Bacinger’s [Monaco](https://github.com/bacinger/f1-circuits/blob/master/circuits/mc-1929.geojson) and [Interlagos](https://github.com/bacinger/f1-circuits/blob/master/circuits/br-1940.geojson) data. The MIT notice in the game alongside Spa also covers these plans.

Both plans are projected into local coordinates and enlarged to provide passing room at racing speed. Elevation profiles are authored for gameplay. The resulting laps measure approximately 11.10 km and 9.65 km.

## Nürburgring Nordschleife

The 20.832 km lap follows the standalone Nordschleife. The starting grid sits on a straighter approach to Tiergarten. The Karussell has extra banking. New timing keys keep Obsidian Run results separate.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Elevations derive from NASA SRTM. The input coordinate triples come from [AsgerJon’s survey export](https://github.com/AsgerJon/JoyDrive/blob/main/core/src/nordschleife.csv). The Nordschleife coordinate data and its adapted centre line are available under the same ODbL terms. The triples are embedded in the ring branch of `grandCircuit`. The function converts northing into the game’s Z axis, shifts elevation, offsets the grid, smooths bends, separates adjacent hairpin arms and resamples to 2,400 intervals.

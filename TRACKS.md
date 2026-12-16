# VECR circuit data

The 16-round championship starts in Plymouth and finishes at Spa. The loading screen and menu use the same 3D preview function (`Ar`) and playable route (`yc`) in `index.html`. The game builds the routes offline before loading the embedded sky images. Widths, scenery, corner markers and turn profiles are VECR adaptations. Sector distances are approximate.

## Sky Carnival

Start on Thunder Rail and cross Star Plaza on the lowest deck. Each return brings you one level higher as you race through Wheel Plaza, Splash Falls and Rose Gardens before heading back to Thunder Rail. White sections mark the three vertical loops.

![Sky Carnival circuit viewed from above](docs/sky-carnival.png)

The four centre decks are spaced 62 metres apart. The new route uses the `.star-plaza` timing key to keep previous best times and ghosts separate.

## New rounds

| Round | Circuit | VECR distance | Feature |
| --- | --- | --- | --- |
| 9 | Bathurst | 14.50 km | Mount Panorama climb and Conrod Straight |
| 11 | Singapore | 12.20 km | Marina Bay at night |
| 12 | Suzuka | 13.90 km | Two-level figure eight |
| 13 | Laguna Seca | 10.10 km | Corkscrew descent |
| 14 | Fuji Speedway | 11.90 km | Long pit straight facing Mount Fuji |

Singapore and Suzuka use Tomislav Bacinger’s [Marina Bay](https://github.com/bacinger/f1-circuits/blob/master/circuits/sg-2008.geojson) and [Suzuka](https://github.com/bacinger/f1-circuits/blob/master/circuits/jp-1962.geojson) plans under the MIT notice included in the game. The local projection uses the first vertex as its origin. Singapore reverses the source order to run towards Sheares. Bathurst, Laguna Seca and Fuji are hand-drawn interpretations. All five routes have authored elevation, expanded dimensions and smoothed corners for VECR.

The calendar sequence is independent of storage IDs. Bathurst uses ID 6 with a separate record and ghost key. The remaining additions use IDs 12 to 15. Existing championship saves already at the Nürburgring or Spa resume on the same course with their scores intact.

## Monaco and Interlagos

The plans come from Tomislav Bacinger’s [Monaco](https://github.com/bacinger/f1-circuits/blob/master/circuits/mc-1929.geojson) and [Interlagos](https://github.com/bacinger/f1-circuits/blob/master/circuits/br-1940.geojson) data. The MIT notice in the game alongside Spa also covers these plans.

Both plans are projected into local coordinates and enlarged to provide passing room at racing speed. Elevation profiles are authored for gameplay. The resulting laps measure approximately 11.10 km and 9.65 km.

## Nürburgring Nordschleife

The 20.832 km lap follows the standalone Nordschleife. The starting grid sits on a straighter approach to Tiergarten. The Karussell has extra banking. New timing keys keep Obsidian Run results separate.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Elevations derive from NASA SRTM. The input coordinate triples come from [AsgerJon’s survey export](https://github.com/AsgerJon/JoyDrive/blob/main/core/src/nordschleife.csv). The Nordschleife coordinate data and its adapted centre line are available under the same ODbL terms. The triples are embedded in the ring branch of `grandCircuit`. The function converts northing into the game’s Z axis, shifts elevation, offsets the grid, smooths bends, separates adjacent hairpin arms and resamples to 2,400 intervals.

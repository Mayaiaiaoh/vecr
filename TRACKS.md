# VECR circuit data

The 30-round championship starts at Sky Carnival, visits Spa in round 15 and finishes at Le Mans. The loading screen and menu use the same 3D preview function (`Ar`) and playable route (`yc`) in `index.html`. The game builds the routes offline before loading the embedded sky images. Widths, scenery, corner markers and turn profiles are VECR adaptations. Sector distances are approximate.

## Falmouth Riviera

Cornwall joins Plymouth City in Devon on page one. Falmouth occupies round 5 (storage ID 31). Polar Rift remains archived under ID 1 with its original times and ghosts. An older championship keeps its points and replaces the retired round in its saved order.

The 26,579.64 m VASTA Track 04 loop starts at Events Square. Its 14,766 survey samples drive the distance lookup for 3,120 simulation steps. Tight bends receive extra curve samples shared by the road, rails and craft. The town and road use 5.3 world units per metre to give the field passing room, including beneath the High Street link. High Street passes beneath the mapped upper storey of way 656533927, between 656533924 and Ludgate House (656533926), at 6,074.76–6,081.88 m. Raised shoulders fade at covered sections. Two rural stretches at 16,900–17,240 m and 17,620–18,330 m have breakable hedges.

The adapted map database is embedded in `rivieraData()` in `index.html`. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Contains Environment Agency information © Environment Agency copyright and/or database right, licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Elevations are partly estimated. Road widening, fictional connections, banking and architectural detailing are game adaptations.

Run `node tests/race.cjs --riviera` to check the archive migration, passage, two-wide clearance, edge angles, opening traffic, banking, hedge impacts and a three-lap race with 16 entrants.

## Second page

The last slot of the 4 × 4 picker switches pages without changing the active circuit. The first page retains its own display order. The second page follows the championship order.

Null Circuit is archived under storage ID 4. Its route, times and ghosts remain intact. On resuming an older championship, the game keeps earned points and skips the retired grid. A qualifying result for that grid is discarded. Existing circuit IDs are unchanged.

| Round and ID | Circuit | VECR lap | Layout |
| --- | --- | --- | --- |
| 16 | Monza | 14.30 km | [it-1922](https://github.com/bacinger/f1-circuits/blob/master/circuits/it-1922.geojson) |
| 17 | Silverstone | 14.60 km | [gb-1948](https://github.com/bacinger/f1-circuits/blob/master/circuits/gb-1948.geojson) |
| 18 | Imola | 12.70 km | [it-1953](https://github.com/bacinger/f1-circuits/blob/master/circuits/it-1953.geojson) |
| 19 | Villeneuve | 11.50 km | [ca-1978](https://github.com/bacinger/f1-circuits/blob/master/circuits/ca-1978.geojson) |
| 20 | Paris | 11.40 km | Original Seine street loop |
| 21 | London | 12.10 km | Original Thames street loop |
| 22 | New York | 12.80 km | Original Manhattan street loop |
| 23 | Las Vegas | 15.20 km | [us-2023](https://github.com/bacinger/f1-circuits/blob/master/circuits/us-2023.geojson) |
| 24 | Austin | 14.30 km | [us-2012](https://github.com/bacinger/f1-circuits/blob/master/circuits/us-2012.geojson) |
| 25 | Long Beach | 9.80 km | Waterfront adaptation |
| 26 | Daytona | 10.10 km | Banked tri-oval adaptation |
| 27 | Azerbaijan | 15.00 km | [az-2016](https://github.com/bacinger/f1-circuits/blob/master/circuits/az-2016.geojson) |
| 28 | Zandvoort | 11.30 km | [nl-1948](https://github.com/bacinger/f1-circuits/blob/master/circuits/nl-1948.geojson) |
| 29 | Barcelona | 12.20 km | [es-1991](https://github.com/bacinger/f1-circuits/blob/master/circuits/es-1991.geojson) |
| 30 | Le Mans | 19.50 km | Circuit de la Sarthe adaptation |

The nine linked plans use Tomislav Bacinger’s f1-circuits data under the MIT notice included in the game. The game embeds projected coordinates in metres, with east along X and south along Z. The remaining six plans are hand-authored. Road widths, gradients, banking, sector markers and scenery are designed for VECR. The Vegas grid starts 64 source metres earlier for a smoother approach. The Baku route separates parallel streets across the lap.

## Sky Carnival

Start on Thunder Rail and cross Star Plaza on the lowest deck. Each return brings you one level higher as you race through Wheel Plaza, Splash Falls and Rose Gardens before heading back to Thunder Rail. White sections mark the three vertical loops.

![Sky Carnival circuit viewed from above](docs/sky-carnival.png)

The four centre decks are spaced 62 metres apart. The new route uses the `.star-plaza` timing key to keep previous best times and ghosts separate.

## Original calendar additions

| Round | Circuit | VECR distance | Feature |
| --- | --- | --- | --- |
| 8 | Bathurst | 14.50 km | Mount Panorama climb and Conrod Straight |
| 10 | Singapore | 12.20 km | Marina Bay at night |
| 11 | Suzuka | 13.90 km | Two-level figure eight |
| 12 | Laguna Seca | 10.10 km | Corkscrew descent |
| 13 | Fuji Speedway | 11.90 km | Long pit straight facing Mount Fuji |

Singapore and Suzuka use Tomislav Bacinger’s [Marina Bay](https://github.com/bacinger/f1-circuits/blob/master/circuits/sg-2008.geojson) and [Suzuka](https://github.com/bacinger/f1-circuits/blob/master/circuits/jp-1962.geojson) plans under the MIT notice included in the game. The local projection uses the first vertex as its origin. Singapore reverses the source order to run towards Sheares. Bathurst, Laguna Seca and Fuji are hand-drawn interpretations. All five routes have authored elevation, expanded dimensions and smoothed corners for VECR.

The calendar sequence is independent of storage IDs. Bathurst uses ID 6 with a separate record and ghost key. The remaining additions use IDs 12 to 15. Existing championship saves already at the Nürburgring or Spa resume on the same course with their scores intact.

## Monaco and Interlagos

The plans come from Tomislav Bacinger’s [Monaco](https://github.com/bacinger/f1-circuits/blob/master/circuits/mc-1929.geojson) and [Interlagos](https://github.com/bacinger/f1-circuits/blob/master/circuits/br-1940.geojson) data. The MIT notice in the game alongside Spa also covers these plans.

Both plans are projected into local coordinates and enlarged to provide passing room at racing speed. Elevation profiles are authored for gameplay. The resulting laps measure approximately 11.10 km and 9.65 km.

## Nürburgring Nordschleife

The 20.832 km lap follows the standalone Nordschleife. The starting grid sits on a straighter approach to Tiergarten. The Karussell has extra banking. New timing keys keep Obsidian Run results separate.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Elevations derive from NASA SRTM. The input coordinate triples come from [AsgerJon’s survey export](https://github.com/AsgerJon/JoyDrive/blob/main/core/src/nordschleife.csv). The Nordschleife coordinate data and its adapted centre line are available under the same ODbL terms. The triples are embedded in the ring branch of `grandCircuit`. The function converts northing into the game’s Z axis, shifts elevation, offsets the grid, smooths bends, separates adjacent hairpin arms and resamples to 2,400 intervals.

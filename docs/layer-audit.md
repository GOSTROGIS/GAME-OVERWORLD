# Layer completeness audit — 2026-12-15

Internal audit record. Not live-site copy.

Scope: every layer theme across the 25 overworld regions, counted from the
published region files on origin (not index manifests, which lagged the data
during the held-back publish): HOLLOW-MARCH-UTILITIES, HOLLOW-MARCH-BUSINESSES,
HOLLOW-MARCH-LAYERS, HOLLOW-MARCH-PARCELS. Gabriel's direction: make sure all
data layers exist across all regions; restricted geometry is publishable with
provenance noted; free sources only.

Legend: `✓` present · `∅` genuinely empty (source queried, nothing there —
ghost fjord, unincorporated desert, no transit service) · `◐` in flight in
another lane (see below) · `—` missing, no fetchable free source found yet.

| region | pow | gas | wat | sew | tel | biz | tra | lan | zon | rec | civ | haz | bou | his | agr | hyd | cem | par | add | tro |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| anchor-field | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| blind-serai | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ∅ |
| cairnmarket | ✓ | ◐ | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ◐ | ◐ | ✓ |
| cinderward | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| court-common | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| dunmire-ferry | ✓ | ∅ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| ebb-strand | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| far-mile | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| gloamharbor | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| hollow-abbey | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| howe-sound | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| innermost-village | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| last-bed | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| mirror-salt | ✓ | ◐ | ◐ | ◐ | ✓ | ✓ | ✓ | ✓ | ∅ | ✓ | ✓ | ✓ | ✓ | ✓ | ∅ | ✓ | ✓ | ◐ | ◐ | ✓ |
| ninth-mile | ✓ | ✓ | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| pale-measure | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| rime-lantern | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| rushlight-fen | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| salt-watch | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ∅ |
| sluice-chapel | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| smothered-kiln | ✓ | ∅ | ✓ | ∅ | ∅ | ✓ | ✓ | ✓ | ∅ | ✓ | ∅ | ✓ | ✓ | ✓ | ∅ | ✓ | ∅ | ◐ | ◐ | ∅ |
| unclaimed-fields | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| washhouse-row | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ✓ |
| white-meridian | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ∅ |
| white-wells | ✓ | ◐ | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ◐ | ∅ |

Columns: pow=power · gas=gas · wat=water · sew=sewer · tel=telecom · biz=businesses · tra=transport · lan=landuse · zon=zoning · rec=recreation · civ=civic · haz=hazards · bou=boundary · his=historic · agr=agriculture · hyd=hydro · cem=cemetery · par=parcels · add=addresses · tro=transit-routes

## Before → after (regions present, of 25)

| theme | before audit | after gap-fill |
|---|---:|---:|
| power / businesses / transport / landuse / recreation / hazards / boundary / historic | 25 | 25 |
| hydro | 21 | 25 |
| zoning (proper, incl. zoning-regional) | 6 | 13 |
| agriculture | 22 | 22 (Mono Williamson Act added at unclaimed-fields, already present) |
| civic / cemetery | 24 | 24 (smothered-kiln ∅) |
| transit routes | 20 | 20 (5 ∅ rural, OSM route relations queried, none) |
| water / sewer / telecom / gas | 24 / 19 / 23 / 12 | in flight, see below |
| parcels / address points | 0 | in flight, see below |

## Gap-fill landed in this audit

HOLLOW-MARCH-LAYERS `712a803` (tools/bake_gapfill_audit.py, ≤900 KB/region,
existing features untouched, provenance per source in each region file):

- Zoning: anchor-field (City of Tacoma Zoning Districts, 7,191 fetched,
  grid-thinned to 1,400), gloamharbor (Oregon Framework Zoning, 566),
  howe-sound (District of Squamish Zoning, 487), rushlight-fen (Metro
  Vancouver Regional Land Use Designation, parcel-level, 6,000 fetched,
  thinned to 900), white-wells + white-meridian (Nye County Zoning),
  unclaimed-fields (Mono County Landuse Designations Blocks, 34; the
  Zoning Blocks layer is empty in that bbox).
- Hydro: cairnmarket, dunmire-ferry, gloamharbor, rushlight-fen — OSM
  waterways/water bodies (the hydro theme previously held only
  springs/waterfalls/glaciers, so river/coast regions read as zero).
- Agriculture: unclaimed-fields Mono County Williamson Act contracts (44).

Source-repo extracts, each with its funnel entry (`-index.json`) in the
same commit, existing organization, provenance + restricted flag noted:

- CONSULTINGUSA1 `92891d0`: data/us/wa/tacoma/landuse,
  data/us/or/astoria/landuse, data/us/nv/beatty/landuse,
  data/us/nv/tonopah/landuse, data/us/ca/bridgeport/landuse,
  data/us/ca/bridgeport/agriculture.
- CONSULTING3 `e93d3b8`: data/ca/bc/squamish/landuse,
  data/ca/bc/delta/landuse.

## In flight in other lanes (not touched, to avoid collisions)

- Parcels + address points: HOLLOW-MARCH-PARCELS exists with bake tools and
  a source mapped for every region (WaTech WA, ParcelMap BC, Nevada county,
  Utah UGRC + address points, GeoYukon + civic addresses, Kenai, Juneau DNR,
  Marion/Metro/Clatsop OR, Mono CA, Twin Falls ID, Washoe addresses);
  origin still holds only README + tools, three region files baked locally.
  All 50 parcels/address cells are ◐ until that lane publishes.
- Utilities: a catalogue-network bake for all 25 regions exists as a local
  unpushed commit in the utilities lane (water/sewer/telecom/gas counts far
  above the OSM-only origin files; court-common telecom and most sewer
  cells fill there). Origin utilities remain the OSM-only bake. Remaining
  zero after that bake: gas 13 regions, sewer 6, water mirror-salt,
  telecom smothered-kiln — no intersecting catalogue utility service was
  found for those cells in that bake; gas distribution in particular is
  barely published anywhere free.
- Zoning/hazards/transit held-back publish completed during this audit
  (HOLLOW-MARCH-LAYERS through `08b18f7`): US flood/wildfire/contaminated,
  OSM transit-route relations, and the catalogue's restricted examples are
  in. The audit gap-fill above sits on top of that head.

## Still missing (—), plainly

- Zoning, 12 regions: cinderward, court-common, far-mile, last-bed,
  ninth-mile (BC municipal/regional-district zoning: no layer in the funnel
  catalogue and none found on ArcGIS Hub for Trail/Rossland/Castlegar,
  Cariboo RD, Cache Creek/Ashcroft/Clinton, Harrison/Agassiz/Hope,
  Yale/Boston Bar — landuse rings + BC land-plan polygons are the proxy);
  dunmire-ferry, innermost-village (Pacific/Wahkiakum and Clallam county
  zoning: no free ArcGIS service found); ebb-strand (Kenai Peninsula
  Borough has no borough-wide zoning; Homer zoning not published as a
  free service found); rime-lantern (City & Borough of Juneau zoning
  service epv.ci.juneau.ak.us returns a maintenance/503 page — unfetchable,
  retry later); salt-watch (Twin Falls County / Elko County zoning: no
  free service found); mirror-salt + smothered-kiln ∅ (unincorporated
  salt pan / ghost fjord, no zoning authority layer).
- Agriculture, cairnmarket: no farmland/orchard tagging found in OSM for
  the Dawson bbox and no Yukon agriculture layer extracted yet; mirror-salt
  and smothered-kiln ∅ (salt desert / ghost fjord).
- Businesses are anonymized trade + coordinates only in the public funnel;
  contacts remain in the private BUSLOC programme. All 25 regions present.

## Unfetchable / paywalled

- Juneau zoning + parcels city service: 503 maintenance page (DNR borough
  parcel archive is the parcels lane's substitute).
- No purchases were made; nothing paywalled was used. Catalogue sources
  with no endpoint or no bbox intersection are recorded in the layers
  index catalogueSurvey and the parcels bake's UNFETCHABLE list.


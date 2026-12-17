# Area Agency on Aging (AAA) data packs

These files feed the planned "Enter your ZIP code" lookup (roadmap item 4).
A pack answers: which county is this ZIP code in, and which Area Agency on
Aging serves that county? The app code is `src/lib/aaaLookup.ts`. The build
script is `scripts/build-aaa-lookup.mjs`.

No pack is in the app yet. A pack is added only after both sources below are
downloaded and checked by a person.

## Sources (primary only)

1. **ZIP code → county:** the U.S. Census Bureau's 2020 ZCTA to County
   Relationship File (pipe-delimited `.txt`), from
   https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.html.
   A ZCTA is the Census version of a ZIP code, and only approximates it: a few
   addresses near a county line can fall in a neighbouring ZCTA. Some ZIP codes,
   such as PO boxes, have no ZCTA; the lookup returns "unknown" for those.
2. **County → agency:** the state's own official list of its Area Agencies on
   Aging and the counties each one serves. For Missouri, that is the
   Department of Health and Senior Services (`health.mo.gov`).

## Steps

1. Download the Census file and note the date.
2. Write `data-sources/aaa/<state>-agencies.json` from the state's list. Use the
   format in the header comment of `scripts/build-aaa-lookup.mjs`. County names
   must match the Census file exactly ("St. Louis city" and "St. Louis County"
   are different counties).
3. Add every agency phone number to `facts/ledger.json`, with its source and the
   date you checked it.
4. Run, from `apps/web`:

   ```bash
   node scripts/build-aaa-lookup.mjs \
     --relationship ~/Downloads/tab20_zcta520_county20_natl.txt \
     --census-retrieved YYYY-MM-DD \
     --agencies data-sources/aaa/mo-agencies.json \
     --out src/data/aaa/mo.json
   ```

   It stops without writing anything if a column is missing, a county name
   doesn't match, a county is listed twice, or any county has no agency.
5. Spot-check at least five ZIP codes, including one that crosses a county
   line, against the state's list.

## Safety rules

- Never pick a county for the person when the data shows more than one. A ZIP
  code that crosses county or state lines asks which county they live in.
- Even a one-county result is only the most likely county. Show the county name
  and always offer "Not your county?".
- The lookup returns "unknown" when it can't place a ZIP. The screen must then
  show the Eldercare Locator phone number. (No screen uses the lookup yet.)
- `src/data/data-integrity.test.ts` checks every pack in `src/data/aaa/`: the
  pack must be consistent, and each agency phone number must be in
  `facts/ledger.json` with the pack file listed.
- Educational information only. People should confirm with the agency.

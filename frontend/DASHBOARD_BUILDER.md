# Dashboard Builder

Open `/analytics/builder` through either Explorer or Researcher preview. Both roles use the same import and profiling code. Explorer sees plain-language guidance. Researcher sees additional methodology. This stage includes schema and data-quality inspection.

## Preview

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open `http://localhost:5173/login`, choose a preview role, then open **Analytics & Insights → Dashboard Builder**. Choose or drop a CSV, open a column to change its active type, and use **Apply missing tokens** to update the missing-value policy. **Automatic** restores inference. **Clear dataset** returns to the initial state. Browse or drop another CSV to replace it.

## CSV contract

One file with a `.csv` extension is accepted, up to **3 MiB**, **25,000 data records**, **50 columns**, **500,000 data cells**, and **8 KiB per decoded field**, including header fields. The preview shows at most **100 records**. An exceeded limit rejects the import. The worker decodes UTF-8 strictly, including an optional BOM. A small strict reader checks the CSV grammar and keeps positional values. It accepts commas, escaped double quotes, quoted line breaks, and LF or CRLF record separators, including files that mix those separators. Bare carriage returns between records, partial quoting, text after a closing quote, inconsistent widths, and blank headers are errors. Error positions name logical CSV records, with record numbering including the header and skipped blank lines.

Zero-character physical records outside quoted fields are ignored. Explicit empty records such as a comma-separated row of empty fields or a quoted empty cell are kept when their width matches. A file must contain a header and at least one data record with a nonblank cell under the default policy. Field strings preserve decoded value text, including surrounding whitespace and embedded line endings. The BOM, separating commas, and quoting syntax are CSV structure. Repeated headers preserve their names and get positional IDs such as `column-1` and `column-2`.

## Inference and quality

The worker inspects every accepted row. The order is intentional:

1. All-missing columns require review.
2. A header token such as `id`, `identifier`, `uuid`, `guid`, or `sku`, with compact values, supports an Identifier inference. Compact values are at most 128 characters and use letters, numbers, or `_.:+/-`. Integer-only columns with any leading-zero spelling or unsafe integer also infer Identifier.
3. Boolean, calendar date, zoned timestamp, and numeric inference each require all nonmissing values to match. Booleans accept only case-insensitive `true` and `false`. Dates use Gregorian `YYYY-MM-DD`. Timestamps require uppercase `T`, hours and minutes, optional seconds and up to nine fractional digits, and `Z` or a signed offset through 14:00. An unknown offset of `-00:00` requires review. Regional date strings and timezone-free datetimes require review. Numeric parsing accepts signed decimal and scientific notation with finite results. Unsafe integer results and nonzero values that underflow to zero are incompatible. Decimal interpretations otherwise use JavaScript floating-point precision. Original strings always remain available.
4. Mixed typed values and unsupported date-like or numeric-like values require review. Other text infers Categorical when values are all single-line and at most 80 characters, with distinct count at most 20 and at most the larger of 4 or half the nonmissing count. The remaining values infer Text.

Typed checks trim surrounding whitespace for interpretation. Manual overrides recompute compatibility on the same source cells. A numeric override can explicitly interpret a padded safe integer. Display labels and units are presentation metadata. They leave the values and their interpretations intact and perform no unit conversion.

Empty and whitespace-only cells are missing. Additional tokens are opt-in, one per line, with case-sensitive exact matching after trimming. For each column, total observations equal missing + invalid + valid. Invalid means a nonmissing cell incompatible with the active typed interpretation. Identifier, text, categorical, and review types retain present strings without numeric, boolean, or calendar validation. A column remains in review while its active type requires review or it has invalid cells.

Dataset percentages divide by total data cells. Column percentages divide by that column’s observation count. Completeness is the share of cells present, including present invalid cells. Distinct counts use exact nonmissing raw strings. Duplicates count repeated positional value arrays beyond the first instance using collision-safe JSON serialization. Records stay in order and duplicates remain available for later analysis.

## Worker lifecycle and future integration

`csv.js` and `profiling.js` supply testable processing logic. The dedicated worker runs `workerSession.js` and owns the complete positional dataset. React receives per-column and dataset summaries and a preview with cell status, never the full dataset as a separate payload. `workerController.js` owns request IDs, retains only the newest queued reprofile, rejects stale replies, and terminates the worker on replacement, cancel, clear, or unmount. Canceling an active reprofile clears the dataset and requires reimport. Audio uses the existing completion event for an explicitly imported file only.

Files, file names, settings, and results are temporary browser memory. The builder makes no dataset network requests and writes no dataset state to browser storage or URLs. The browser’s file selection and local device behavior remain outside app control. Long preview values are collapsed by default, with the full string available on demand. Preview rendering costs vary across devices. Real-browser performance should be checked separately from Node worker timings.

Task 08D can add worker operations for statistics, filters, and chart preparation over the authoritative rows. Use positional IDs, the active type and token policy, and `interpretNonmissing` as the starting contract. Exclude identifiers from quantitative statistics unless explicitly reclassified. Keep complete-data calculations separate from preview rows and rendered samples. Keep exports and any rendering of formula-like data subject to their own format-specific safeguards.

## Synthetic check

```csv
sample_id,value,good
001,0,true
002,NA,false
002,NA,false
003,,true
004,no,false
```

Initial results are **5 records**, **3 columns**, **15 cells**, **1 missing**, **0 invalid**, **93.33% completeness**, and **1 exact duplicate beyond the first**. The proposed types are Identifier, Requires review, and Boolean. Changing `value` to Numeric gives 3 invalid cells. Adding `NA` as a missing token gives 3 missing, 1 invalid, and 80.00% completeness with the same duplicate count. The source strings and order remain visible.

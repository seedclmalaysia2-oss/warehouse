---
name: warehouse-unlisted-csg
description: Use when a store is missing from the ECP Consignment outlet search after a CSG upload, an uploaded CSG shows on no outlet, a new store has to be added from its CSG file, or a product shows an odd name (a stock code) after an upload.
---

# A store is missing after a CSG upload

This repository is public: keep store names, staff emails and stock figures out of
this file and out of commit messages.

## Cause

Outlets come from the stock lines of the current workbook. The general CSG uploads
(`/api/consignment/docs` and `/docs/multi`) file the document. When the workbook
does not list the CSG number, no outlet shows it until it is added to a store.

A file holding **one** CSG is added by itself (`placeUploaded`). It is left for the
steps below when the file names no store, the name only partly matches an existing
store, or the store is new and the document's salesperson is not one the workbook
knows. Files holding many CSGs are never added by themselves.

For a single CSG still waiting, uploading its file again runs the automatic step.

## Resolve it in the app

1. Open **ECP Consignment > Outlets** and search the store name or CSG number.
   A matching saved file shows above the table as "on no store yet". Without a
   search, press **Show them**.
2. Check **Store**. It is filled from the document's "To counter", which the ERP
   can cut short. If the store already exists under a fuller name, pick that name
   from the list so a second copy of the store is not created.
3. A new store needs a **Salesman**. Documents often carry none: ask the user,
   never guess.
4. Press **Add to store**. The store appears in search and in the totals at once.

To undo, open the store and press **Delete CSG** on that row. The stock comes off,
and the file can be restored from Deleted files.

## Rules

- Do not add every unlisted CSG in one go. The workbook is cleaned by hand, so
  some may be left out on purpose. Add the ones the user names.
- Added stock is carried into later workbook uploads until the workbook lists that
  CSG number (`importConsignment` in `src/lib/consignment/store.ts`). From then on
  the workbook's figures are used.
- A new store has no state or town until the workbook lists it.
- Changing live data needs the user's go-ahead.

## Where the code is

| Part | File |
|---|---|
| Which saved files are on no store; adding one, by hand or on upload | `src/lib/consignment/unlisted.ts` |
| Route | `src/app/api/consignment/unlisted/route.ts` |
| Panel on the Outlets page | `src/components/consignment/unlisted-csgs.tsx` |
| Writing the stock lines | `addOutletLines` in `src/lib/consignment/store.ts` |
| Product names | `normalizeProduct` in `src/lib/consignment/parse.ts` |

## If a product shows a stock code as its name

The document uses the ERP's description and `normalizeProduct` has no rule for it.
Add a rule that maps it to the workbook's product name, then ask before correcting
lines already stored (sheet "Outlet upload").

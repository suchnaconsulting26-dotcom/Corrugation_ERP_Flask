# TODO: Implement Inventory Search Functionality

## Task: Make working "search" in inventory section by searching date or product type or reel no or size, and display filtered data.

## Information Gathered:
- Inventory section is in `index.html` with table `#inventoryTable` and search input `#inventorySearch`.
- Current `filterInventory` method in `app.js` only filters by category (product_type).
- Table columns: Date (0), Product type (1), Reel no (2), Size (3), BF (4), GSM (5), Weight (6), Stock (7), Status (8), Total Value (9), Actions (10).
- Search should be case-insensitive and match partial strings in Date, Product type, Reel no, or Size columns.
- Filtering is client-side, no backend changes needed.

## Plan:
- Update `bindEvents` in `app.js` to bind `#inventorySearch` input to `filterInventory` with both search term and category.
- Update `filterInventory` method to accept `searchTerm` and `category` parameters.
- In `filterInventory`, check each row for matches in category and search term across specified columns.
- Update `showSection` for inventory to reset search input and call `filterInventory` with empty values to show all initially.
- Ensure category filter also considers current search term.

## Dependent Files to be edited:
- `app.js`: Update `bindEvents`, `filterInventory`, and `showSection` methods.

## Followup steps:
- Test the search functionality by entering terms in the search box and verifying filtered results.
- Test combination with category filter.
- Ensure search works on date (DD/MM/YYYY format), product type, reel no, and size.

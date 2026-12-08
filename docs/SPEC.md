# OK Home — Product Specification

> A calm, Apple-style household manager for keeping the home stocked.

---

## 1. Overview

**OK Home** is a household inventory app for a two-person home (Or and Kobi). It tracks the items the house needs to keep replenishing, such as groceries, cleaning supplies and toiletries. It knows how often each item should be bought, shows how much is left at home, and flags items **3 days before** they need to be restocked.

**Core goals**

- One shared list of everything the house needs to keep in stock.
- Know at a glance what needs to be bought, where to buy it and who is responsible.
- Make "I bought it" a one-tap action.
- Look and feel like a native Apple app.

---

## 2. App Identity

| Attribute | Value |
|---|---|
| Name | **OK Home** |
| Tagline | *Everything at home, OK.* |
| Platform | iOS first (iPhone); iPadOS and web as later options |
| Language | English (UI), with RTL support planned for Hebrew item names |

### App Icon

- **Concept:** two round cookies set close together and tilted toward each other, like a pair of lovebirds. They share a single small heart, or one chocolate chip shaped like a heart sits between them.
- **Style:** flat and soft, in the iOS icon style: a rounded-square ("squircle") mask, a warm cream-to-peach gradient background and golden-brown cookies with dark-brown chips.
- **Variants:** light, dark (deep warm-brown background) and tinted (monochrome) icons, as required by iOS 18+.
- **Small sizes:** at 29–40 pt the heart can be dropped so only the two cookies show.

---

## 3. Users & Sign-In

The app has two household members:

| User | Avatar color | Initial |
|---|---|---|
| **Or** | Blue (`systemBlue`) | O |
| **Kobi** | Orange (`systemOrange`) | K |

- **Sign-in screen:** the app icon, the title "OK Home" and two large circular avatar buttons: *Continue as Or* / *Continue as Kobi*.
- No passwords in v1. Selecting a user is enough, and the choice is remembered on the device. Face ID / passcode lock is optional later.
- **Switch user:** from the Profile tab, or by long-pressing the avatar in the navigation bar.
- The active user is used for:
  - the default "My Items" filter
  - recording **who marked an item as purchased**
  - personal notifications (each user is notified only about items they are responsible for, plus unassigned items)
- Both users see and edit the same shared data.

---

## 4. Data Model

### 4.1 Item

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | ✓ | Unique identifier |
| `name` | String | ✓ | e.g. "Milk 3%", "Dishwasher tablets" |
| `emoji` / `icon` | String | – | Optional SF Symbol or emoji for quick recognition |
| `category` | Category | ✓ | The topic the item belongs to (see 4.2) |
| `homeArea` | HomeArea | ✓ | Where it lives in the house (see 4.3) |
| `storeType` | StoreType | ✓ | Where it should be bought (see 4.4) |
| `owner` | User? | – | Or / Kobi / unassigned. The person responsible for buying it |
| `frequency` | Frequency | ✓ | How often it needs to be bought (see 4.5) |
| `quantityAtHome` | Number | ✓ | Current amount at home |
| `unit` | String | – | e.g. "units", "packs", "liters", "kg" |
| `minQuantity` | Number | – | Optional. If `quantityAtHome` falls to or below this value, the item is flagged regardless of date |
| `lastPurchasedAt` | Date? | – | Set automatically when marked as purchased |
| `lastPurchasedBy` | User? | – | Set automatically |
| `nextDueAt` | Date | computed | `lastPurchasedAt + frequency` |
| `status` | Status | computed | See section 5 |
| `notes` | String | – | Brand, size, "only the blue one", etc. |
| `createdAt` / `updatedAt` | Date | ✓ | Audit fields |

### 4.2 Category (topic)

Editable list. Defaults:
Dairy · Meat & Fish · Produce · Bakery · Dry Goods · Snacks · Drinks · Cleaning · Laundry · Toiletries · Pharmacy · Pets · Household

### 4.3 Home Area

Editable list. Defaults, each with an SF Symbol:

| Area | Symbol |
|---|---|
| Fridge | `refrigerator` |
| Freezer | `snowflake` |
| Pantry | `cabinet` |
| Dishwasher | `dishwasher` |
| Laundry | `washer` |
| Bathroom / Shower | `shower` |
| Toilet | `toilet` |
| Kitchen Counter | `fork.knife` |
| Cleaning Closet | `bubbles.and.sparkles` |

### 4.4 Store Type

Editable list. Defaults:
Supermarket · Butcher · Pharmacy (Super-Pharm) · Greengrocer · Bakery · Pet Store · Online · Other

### 4.5 Frequency

Stored as `{ value: Int, unit: day | week | month }`.
Presets: *Every 3 days, Weekly, Every 2 weeks, Monthly, Every 2 months, Every 3 months*, plus custom.

---

## 5. Status & Restock Logic

Each item has a computed status:

| Status | Rule | Visual |
|---|---|---|
| **OK** | More than 3 days until `nextDueAt`, and above `minQuantity` | Gray / no badge |
| **Due Soon** | `nextDueAt` is within **3 days** (today ≤ due ≤ today + 3) | Orange badge `systemOrange`, "Due in 2 days" |
| **Overdue** | `nextDueAt` has passed | Red badge `systemRed`, "Overdue by 1 day" |
| **Out / Low** | `quantityAtHome` ≤ `minQuantity` (or = 0) | Red badge, "Out of stock" / "Low" |
| **New** | Never purchased (`lastPurchasedAt` is empty) | Blue dot, treated as *Needs to Buy* |

**"Needs to Buy"** = Due Soon + Overdue + Out/Low + New.

### Marking an item as purchased

1. Tap the circular checkbox on the row, or swipe right → **Bought**.
2. A compact sheet asks: *"How many do you have now?"* It is prefilled with the previous quantity plus one, and has a stepper.
3. On confirm:
   - `lastPurchasedAt = now`
   - `lastPurchasedBy = current user`
   - `quantityAtHome = entered value`
   - `nextDueAt` is recalculated
4. The row animates out of the *Needs to Buy* view with a light haptic (`.success`).
5. An **Undo** toast appears for 5 seconds.

### Updating quantity without buying

- An inline stepper on the item detail page, or swipe left → **Update Qty**.
- Changing the quantity does not reset the due date. It can only trigger the Out/Low status.

### Notifications

- A local notification fires **3 days before `nextDueAt`**, at a configurable time (default 09:00), sent to the item's owner.
- An optional daily summary: *"4 items need to be bought — 3 at the Supermarket, 1 at Super-Pharm."*
- The app icon badge shows the count of *Needs to Buy* items for the current user.

---

## 6. Views

All views share the same list engine and the same row component, grouped and filtered differently. Each view has a **search bar** and a **filter menu** (status, owner, store, area, category).

### 6.1 To Buy (default home view)

- Only items in the *Needs to Buy* state.
- Sorted by urgency: Overdue → Out/Low → Due Soon → New.
- A segmented control at the top: **All · Mine · Kobi's / Or's**.
- Empty state: the two-cookie illustration and the text *"All stocked up. OK Home."*

### 6.2 By Store

- Sections: Supermarket, Butcher, Pharmacy, etc., each with a count badge.
- A toggle: **Show only items to buy** (on by default). This turns the view into a shopping list per store.
- **Shopping mode:** tapping a store header opens a focused, full-screen checklist for that store with large rows, quick tick-off and the screen kept awake.

### 6.3 By Home Area

- Sections: Fridge, Pantry, Dishwasher, Laundry, Shower, etc.
- Shows **all** items, not only the ones to buy, with quantity and status, so the user can do a quick walk around the house and update stock.
- Optional **grid layout**: one card per area with the SF Symbol, item count and a red dot if anything in it needs buying.

### 6.4 By Owner

- Sections: **Or**, **Kobi**, **Unassigned**.
- Each section header shows the avatar and a count of items to buy.
- Drag-and-drop between sections (or a context menu → *Assign to…*) to reassign responsibility.

### 6.5 (Optional) Custom Saved Views

- Save any combination of filters and grouping as a named view, e.g. "Weekend Butcher Run". It appears as a pinned item in the sidebar or tab list.

---

## 7. Screens & Navigation

### Tab Bar (iPhone)

| Tab | Icon (SF Symbol) | Content |
|---|---|---|
| To Buy | `cart` | View 6.1 |
| Stores | `storefront` | View 6.2 |
| Home | `house` | View 6.3 |
| People | `person.2` | View 6.4 |
| Settings | `gearshape` | Users, lists, notifications |

On iPad the tabs become a **sidebar** (`NavigationSplitView`).

### Item Row

```
[ ○ ]  🥛  Milk 3%                       2 left   (O)
           Dairy · Fridge · Supermarket   Due in 2 days
```

- Leading: a circular "bought" checkbox.
- Title: the item name. Subtitle: category · area · store.
- Trailing: quantity, a status badge and the owner avatar.
- Swipe right: **Bought** (green). Swipe left: **Update Qty** (blue) and **Delete** (red).
- Long press: context menu with *Bought, Edit, Assign to…, Duplicate, Delete*.

### Item Detail

A grouped inset list (`.insetGrouped`) with these sections:

1. **Header:** large emoji or icon, name and status pill
2. **Stock:** quantity stepper, unit, minimum quantity
3. **Schedule:** frequency, last purchased (date and who), next due
4. **Where:** category, home area, store type
5. **Responsible:** an Or / Kobi / Unassigned picker with avatars
6. **Notes**
7. **History:** the last 10 purchases (date, by whom, quantity)

### Add / Edit Item

- Presented as a **sheet** with a medium/large detent.
- Fields follow section 4.1 order. Only the **name** is required to save. The other fields have smart defaults (last-used category/store, owner = current user, frequency = weekly, quantity = 0).
- Native pickers (menus) for category, area, store and owner.
- "Add another" after saving, for quick bulk entry.

### Settings

- Current user / switch user
- Manage categories, home areas and store types (add, rename, reorder, set an SF Symbol)
- Notifications: reminder lead time (default 3 days), time of day, daily summary on/off
- Data: export / import (JSON / CSV), reset

---

## 8. Design Language (Apple Human Interface Guidelines)

- **Typography:** SF Pro (system font) with Dynamic Type. Large Titles on top-level screens and `.headline` / `.subheadline` in rows.
- **Icons:** SF Symbols throughout, hierarchical rendering.
- **Color:** system semantic colors (`label`, `secondaryLabel`, `systemGroupedBackground`). Accent color is a warm cookie-amber (`#E0A458`), and status colors use `systemOrange`, `systemRed` and `systemGreen`.
- **Materials:** translucent navigation and tab bars, with sheets in the iOS card style.
- **Layout:** inset-grouped lists, generous spacing, 44 pt minimum touch targets.
- **Motion:** spring animations when rows move between sections, plus haptics on "Bought" and on errors.
- **Dark Mode:** full support, following the system appearance.
- **Accessibility:** VoiceOver labels on every control, status never conveyed by color alone (always icon + text), Dynamic Type up to accessibility sizes, Reduce Motion respected.
- **RTL:** layout uses leading/trailing (not left/right) so Hebrew item names display correctly.

---

## 9. Sync & Storage

- **v1:** shared data via **CloudKit shared database** (or Firebase / Supabase for a web version), so Or and Kobi see the same list in real time.
- Local cache for offline use. Changes sync when the device is back online, with last-write-wins conflict resolution per field.
- Each change records `updatedBy` for history.

---

## 10. Suggested Tech Stack

| Layer | iOS-native option | Cross-platform / web option |
|---|---|---|
| UI | SwiftUI | React (Next.js) + Tailwind, styled to Apple HIG |
| State / data | SwiftData | Zustand / TanStack Query |
| Sync | CloudKit (shared zone) | Supabase (Postgres + realtime) |
| Notifications | UserNotifications (local) | Web Push / scheduled function |

---

## 11. Example Seed Data

| Item | Category | Area | Store | Owner | Frequency | Qty |
|---|---|---|---|---|---|---|
| Milk 3% | Dairy | Fridge | Supermarket | Or | Every 3 days | 1 |
| Eggs | Dairy | Fridge | Supermarket | Kobi | Weekly | 6 |
| Chicken breast | Meat & Fish | Freezer | Butcher | Kobi | Weekly | 0 |
| Pasta | Dry Goods | Pantry | Supermarket | Or | Monthly | 3 |
| Dishwasher tablets | Cleaning | Dishwasher | Supermarket | Kobi | Monthly | 10 |
| Laundry detergent | Laundry | Laundry | Supermarket | Or | Every 2 months | 1 |
| Shampoo | Toiletries | Bathroom / Shower | Pharmacy | Or | Every 2 months | 1 |
| Toothpaste | Toiletries | Bathroom / Shower | Pharmacy | Kobi | Monthly | 2 |
| Toilet paper | Household | Toilet | Supermarket | Kobi | Every 2 weeks | 8 |

---

## 12. Scope

### v1 (MVP)
- Sign in as Or / Kobi
- Add, edit and delete items with every field in section 4.1
- Mark as bought, update quantity
- Status logic with the 3-day warning
- The four views: To Buy, By Store, By Home Area, By Owner
- Local notifications
- Shared sync between the two users

### Later
- Shopping mode per store with a shareable list
- Saved custom views
- Purchase history and spending insights
- Barcode scan to add items
- Home Screen widgets ("3 items to buy") and Siri / Shortcuts ("Hey Siri, I bought milk")
- Apple Watch shopping checklist
- Smart frequency: suggest a new frequency based on real purchase intervals

---

## 13. Acceptance Criteria (key flows)

1. **Given** an item with a weekly frequency last bought 5 days ago, **then** it appears in *To Buy* with "Due in 2 days" and an orange badge.
2. **Given** an item past its due date, **then** it appears at the top of *To Buy* with a red "Overdue" badge.
3. **When** Kobi marks an item as bought, **then** it leaves *To Buy*, its next due date is recalculated, and its history shows "Bought by Kobi" with today's date.
4. **When** a user switches from Or to Kobi, **then** the "Mine" filter and notifications switch to Kobi's items.
5. **Given** an item with `minQuantity = 2` and its quantity updated to 1, **then** it appears in *To Buy* as "Low" even if its date is not due.
6. Every view shows the same item consistently. Editing an item in one view updates it everywhere.

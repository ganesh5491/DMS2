# Document Management System - Design Guidelines

## Design Approach

**Selected Approach:** Design System-Based (Linear/Notion-inspired)

**Justification:** This is a utility-focused, information-dense enterprise application where efficiency, clarity, and consistency are paramount. Drawing inspiration from modern productivity tools like Linear, Notion, and Asana ensures professional aesthetics with proven usability patterns for workflow management.

**Core Principles:**
- Clarity over decoration: Every element serves a functional purpose
- Spatial hierarchy: Use whitespace to create clear information groupings
- Progressive disclosure: Show relevant information based on role and context
- Consistent patterns: Predictable interactions across all dashboards

---

## Typography System

**Font Families:**
- Primary: Inter (via Google Fonts) - for UI elements, buttons, labels
- Secondary: System UI fallback for body text

**Type Scale:**
- Page Titles: text-3xl (30px) font-semibold
- Section Headers: text-xl (20px) font-semibold
- Card/Component Titles: text-lg (18px) font-medium
- Body Text: text-base (16px) font-normal
- Metadata/Labels: text-sm (14px) font-medium
- Caption/Helper Text: text-xs (12px) font-normal

**Line Heights:**
- Headers: leading-tight (1.25)
- Body text: leading-relaxed (1.625)
- Form labels: leading-normal (1.5)

---

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16, 24
- Micro spacing (within components): p-2, gap-2
- Component padding: p-4, p-6
- Section spacing: p-8, py-12
- Page margins: p-16, py-24

**Grid Structure:**
- Dashboard layout: Sidebar (w-64 fixed) + Main Content (flex-1)
- Content max-width: max-w-7xl mx-auto
- Card grids: grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6
- Form layouts: max-w-3xl for single-column forms

**Breakpoints:**
- Mobile: base (< 768px) - single column, stacked navigation
- Tablet: md (768px+) - 2-column grids, compact sidebar
- Desktop: lg (1024px+) - full sidebar, 3-column grids

---

## Component Library

### Navigation & Layout

**Sidebar Navigation:**
- Fixed width (w-64) with role-based menu items
- Logo/branding at top (h-16 flex items)
- Navigation items: p-3 rounded-lg with icon + label
- Active state: distinct visual treatment
- Role indicator badge at bottom

**Top Bar:**
- Height: h-16
- Contains: breadcrumbs, search, notifications bell icon, user avatar dropdown
- Shadow: shadow-sm for subtle depth

### Dashboard Components

**Statistics Cards:**
- Grid layout: 3-4 cards per row (lg:grid-cols-4)
- Card structure: p-6 rounded-xl border
- Content: Large number (text-3xl font-bold) + label (text-sm) + trend indicator
- Icon positioned top-right or left-aligned

**Document List Table:**
- Full-width responsive table with striped rows
- Header: sticky top-0 with text-xs font-semibold uppercase tracking-wide
- Cell padding: px-6 py-4
- Columns: Document Name | Doc Number | Status Badge | Date | Actions
- Status badges: px-3 py-1 rounded-full text-xs font-medium
- Action buttons: icon-only (view, edit, delete) with hover tooltips

**Notification Panel:**
- Positioned: absolute top-16 right-4
- Max height: max-h-96 overflow-y-auto
- Item structure: p-4 border-b hover state
- Unread indicator: small dot (w-2 h-2 rounded-full)

### Form Components

**Document Metadata Form:**
- Container: max-w-3xl p-8
- Section grouping with headers (text-lg font-semibold mb-4)
- Label above input pattern: mb-2 text-sm font-medium
- Input fields: w-full px-4 py-3 rounded-lg border focus:ring-2
- File upload area: border-2 border-dashed p-12 rounded-xl text-center
- Drag-and-drop zone with icon + instructional text

**Form Field Variations:**
- Text inputs: height h-12
- Textareas: min-h-32
- Dropdowns: Full-width with chevron icon
- Date pickers: Calendar icon positioned right
- Checkboxes: Custom styled (w-5 h-5) with label ml-3

### Action Components

**Primary Buttons:**
- Size: px-6 py-3 text-base font-medium
- Corner radius: rounded-lg
- States: default, hover (slight transform), active, disabled (opacity-50)

**Secondary/Outline Buttons:**
- Same sizing as primary
- Border treatment instead of fill

**Icon Buttons:**
- Size: w-10 h-10 rounded-lg
- Centered icon with hover background

**Button Groups:**
- Approve/Decline pairs: gap-3 inline-flex
- Submit form actions: flex justify-end gap-4

### Modal/Dialogs

**Approval/Decline Modal:**
- Overlay: backdrop with backdrop-blur-sm
- Modal: max-w-lg p-6 rounded-2xl centered
- Header: text-xl font-semibold mb-4
- Content area: space-y-4
- Actions: flex justify-end gap-3 mt-6

**Document Preview:**
- Full-screen modal with header bar (close button)
- Content: iframe or PDF viewer centered
- Footer with print/download actions (for permitted users)

### Data Display

**Version History Timeline:**
- Vertical timeline with connecting line
- Each entry: flex items-start gap-4
- Timestamp badge + version number + user + action
- Latest version highlighted

**Activity Log Table:**
- Exportable table with Excel button (top-right)
- Columns: Timestamp | User | Document | Action | Status
- Pagination controls at bottom
- Filters: Role-based, date range, status

### Status Indicators

**Workflow Status:**
- Pending: soft treatment
- Approved: positive treatment
- Declined: warning treatment  
- Issued: success treatment
- Badges: px-3 py-1 rounded-full text-xs font-semibold

**Notification Badges:**
- Counter badges: min-w-5 h-5 rounded-full text-xs
- Position: absolute -top-1 -right-1 on bell icon

---

## Role-Specific Dashboards

**Creator Dashboard:**
- Quick stats: Submitted, Approved, Declined, In Review
- Recent documents table
- "New Document" prominent CTA (top-right)
- Form access with all metadata fields
- Upload area with .docx validation

**Approver Dashboard:**
- Pending reviews counter (prominent)
- Documents awaiting approval table
- Quick action buttons per row
- Department sharing checkbox in approval modal
- Document preview with header/footer applied

**Issuer (MR) Dashboard:**
- All documents overview with version access
- Master controls section
- Issue document workflow with Control Copy generation
- Version comparison view
- Comprehensive activity log

---

## Accessibility & Interactions

**Focus States:**
- 2px ring offset for keyboard navigation
- Visible skip-to-content links
- Semantic HTML structure

**Loading States:**
- Skeleton screens for tables (shimmer effect)
- Spinner overlays for form submissions
- Progress indicators for file uploads

**Animations:**
- Subtle transitions: transition-all duration-200 ease-in-out
- Modal entrance: scale and fade
- Page transitions: None (instant navigation)
- Avoid distracting animations in data-heavy views

---

## Responsive Behavior

**Mobile (< 768px):**
- Sidebar collapses to hamburger menu
- Tables convert to card layout
- Forms remain single-column
- Statistics stack vertically

**Tablet (768px - 1023px):**
- Condensed sidebar (icons only with tooltips)
- 2-column grids where appropriate
- Optimized table columns (hide less critical data)

**Desktop (1024px+):**
- Full sidebar navigation
- 3-4 column grids
- All table columns visible
- Side-by-side modals for approvals

---

## Images

No hero images or marketing imagery needed. This is a pure enterprise application focused on document management workflows. All visual elements are functional UI components, icons, and data displays.
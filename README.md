# NovaDoc

NovaDoc is a university project that brings document management, rich text editing and sharing into one browser workspace. The frontend runs from static files and requires no build step.

**Demo scope** — Anyone can select a fictional identity. Authentication and synchronization are frontend demonstrations. Collaboration works across tabs in the same browser profile on the same origin. Use sample data only.

[Run locally](#run-locally) · [Try collaboration](#collaborate-across-tabs) · [Screenshots](#screenshots) · [Test report](TEST_REPORT.md)

## Overview and objectives

The project explores how four independently developed modules can work together. Its objectives are to make documents easy to find and edit, show how access roles affect the interface, and preserve drafts when two people edit the same document.

## Implemented features

| Area | Capabilities |
| --- | --- |
| Workspace | Grid and list views, title search, sorting, Recent, Starred, Shared with Me and Trash |
| Documents | Create, rename, duplicate, move to Trash, restore and permanently delete |
| Editor | Fonts, sizes, colors, highlighting, headings, alignment, lists, links, undo, redo, keyboard shortcuts and word and character counts |
| Saving and export | Browser autosave, sanitized paste, HTML and plain text downloads, and a print command |
| Sharing | Owner, Editor and Viewer roles, local invitations, private and public link settings, access requests, approval and removal |
| Collaboration | Peer names and approximate cursors, saved changes across tabs, merging of independent edits and private recovery copies for conflicts |
| Appearance | Light and dark themes, responsive navigation and a scrollable formatting toolbar on narrow screens |

## Run locally

Use Git, Python 3 and a recent desktop browser. The team tested the frontend in Microsoft Edge. No Node.js packages, database or API keys are required to run it.

```sh
git clone https://github.com/Arbaz-Shahbaz03/NovaDoc.git
cd NovaDoc
```

Before the frontend merge, run `git switch integration` in a fresh clone. If you already have the integrated files, start in the directory containing `index.html`.

**Windows PowerShell**

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

**macOS or Linux**

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [NovaDoc on localhost](http://127.0.0.1:8000/). Keep the terminal open during the demo and press `Ctrl+C` there to stop the server. Use the same address in every tab. Changing the hostname or port opens a separate browser storage area.

### Demo accounts

Choose **Try the demo as Arbaz** to start with two sample documents. **Continue with Google (demo)** opens the local account picker. No Google credentials are needed.

| Demo identity | Address | Suggested use |
| --- | --- | --- |
| Arbaz | `arbaz@example.com` | Create a document and manage sharing |
| Ayesha | `ayesha@example.com` | Edit the pre-shared Team Meeting Minutes |
| Anosh | `anosh@example.com` | Request editing access in the walkthrough |
| Khubaib | `khubaib@example.com` | Check link access as a third user |

Use the dashboard avatar to switch accounts, change theme or sign out. The account selection survives a refresh in that tab.

### Collaborate across tabs

1. In **tab A**, sign in as Arbaz. Create a document, type two paragraphs and wait for **Saved in this browser**.
2. Select **Share**, invite `anosh@example.com` as **Viewer** and select **Invite**. Reopen **Share** and select **Copy link**.
3. Open **tab B** independently in the same browser profile. Paste the copied URL and choose Anosh. If another account is active, switch accounts from the dashboard and paste the link again.
4. In tab B, confirm **View only**, then choose **Request edit** and **Send request**.
5. In tab A, reopen **Share** and select **Allow**. Tab B should enter editing mode.
6. Edit different paragraphs in each tab. Watch the presence indicators and wait for both tabs to show the saved text. Incompatible edits can create a private recovery copy. Compare its contents with the shared document before discarding anything.

## Screenshots

These captures use fictional demo data. The sharing dialog shows the QA server's port. Copy the link from your own running instance for the walkthrough.

### Dashboard

Find documents by title, change the sort order or open a document from its preview.

![NovaDoc dashboard with navigation, document counts and two sample document cards](docs/screenshots/dashboard.png)

### Document editor

![Web Technologies Project open with the formatting toolbar, saved status and word count](docs/screenshots/editor.png)

### Sharing interface

![Share dialog showing a Viewer invitation, the demo owner and private link controls](docs/screenshots/sharing.png)

### Dark mode

![Dark dashboard in list view with owner and last modified columns](docs/screenshots/dark-mode.png)

### Mobile layout

![Editor at 360 pixels wide with compact controls and a full-width document](docs/screenshots/mobile-editor.png)

## Technology stack

| Layer | Technology |
| --- | --- |
| Interface | HTML5, CSS Grid, Flexbox, media queries and CSS custom properties |
| Application | Vanilla JavaScript, DOM events, hash routing and a contenteditable document surface |
| Browser storage | localStorage for documents and preferences, sessionStorage for the active account |
| Coordination | Storage events for saved changes, BroadcastChannel for presence and Web Locks where available |
| Quality assurance | Playwright Core and Microsoft Edge, installed separately from the application |

## Architecture

The page loads classic scripts in dependency order. `app.js` starts the session and routes storage events. Document actions check the current role against stored records. The editor sanitizes content and saves revisions through the storage module.

```mermaid
flowchart TD
    App["index.html and app.js"] --> Auth["Demo accounts"]
    Auth --> Session["sessionStorage"]
    App --> Dashboard["Dashboard"]
    App --> Editor["Rich text editor"]
    Dashboard --> Actions["Document actions"]
    Dashboard --> Sharing["Sharing and access"]
    Editor --> Sharing
    Sharing --> Actions
    Actions --> Store["Storage and revisions"]
    Editor --> Store
    Editor --> Clean["HTML sanitizer"]
    Store --> Clean
    Store --> Local["localStorage"]
    Local -->|Storage events| Tabs["Other tabs on this origin"]
    Editor <-->|Presence and cursors| Bus["BroadcastChannel"]
    Bus <--> Tabs
```

### Repository structure

```text
NovaDoc/
├── .gitignore
├── README.md
├── TEST_REPORT.md
├── index.html
├── docs/
│   └── screenshots/
│       ├── dashboard.png
│       ├── dark-mode.png
│       ├── editor.png
│       ├── mobile-editor.png
│       └── sharing.png
├── js/
│   ├── app.js
│   ├── auth.js
│   ├── collaboration.js
│   ├── core.js
│   ├── dashboard.js
│   ├── documents.js
│   ├── editor.js
│   ├── sanitizer.js
│   ├── sharing.js
│   ├── storage.js
│   └── ui.js
└── styles/
    ├── components.css
    ├── dashboard.css
    ├── editor.css
    └── main.css
```

## Team

| Team member | Contribution |
| --- | --- |
| Muhammad Khubaib | Dashboard and Navigation |
| Ayesha Rani | Rich Text Editor and Collaboration |
| Anosh Dilshad | Document Management and Storage |
| Arbaz | Sharing, Themes, Application Integration and QA |

## Testing

The [integration and QA report](TEST_REPORT.md#results) records **40 passed, 0 failed, 1 blocked and 3 unimplemented** checks across repository inspection, browser tests and feature review. Browser testing covered six viewport sizes from 360×800 to 1920×1080 in light and dark modes. Print styling and PDF generation were checked. Native printer output remains unverified.

## Current limitations

- Demo identities and access controls are client-side simulations. Invitations send no email. A public link works only where the document is already stored.
- Clearing site data removes local documents. If storage is blocked, temporary edits disappear on reload. There is no server backup or cross-device synchronization.
- Collaboration exchanges saved changes and approximate cursor positions. Conflicting edits may require manual reconciliation.
- Version history, comments and suggestion mode are not implemented. Mobile testing used simulated viewports.

## Future development with ASP.NET Core

The next phase will introduce an ASP.NET Core API with verified identity, server-enforced document permissions, server-side HTML sanitization and durable storage. Planned work includes revocable invitations, asynchronous document APIs and SignalR updates with revision checks and conflict handling across devices.

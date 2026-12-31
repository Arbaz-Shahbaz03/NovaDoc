# NovaDoc integration and QA report

31 December 2026 · Integration baseline `05701fd` plus the fixes below

[Project overview](README.md) · [Screenshots](README.md#screenshots) · [Test results](#results)

**Ready for a classroom demonstration in Edge.** Recommend a reviewed pull request into main for the frontend prototype after checking the current remote diff. This audit gives no production release approval. Use fictional accounts and documents only.

## Project and Git verification

NovaDoc is a static HTML, CSS and vanilla JavaScript editor. The working tree started clean on `integration`. During final documentation preparation, `git fetch origin` confirmed that HEAD and `origin/integration` both pointed to `05701fd`. The fetched `origin/main` pointed to `05150d5`, eight commits behind integration. Neither remote branch had incoming commits at that check.

| Contributor | Local history | Integrated work |
|---|---|---|
| Anosh | 05150d5 | Document actions, revisions, permissions and storage |
| Khubaib | fc7be4b, merge 1261263 | Account UI, dashboard, navigation and helpers |
| Ayesha | f69bc72, 222bd02, path correction 2ab4d34, merge fcfd5ac | Editor, sanitizer, collaboration and editor CSS |
| Arbaz | 219be3b, merge 05701fd | Application shell, shared UI, startup, sharing and themes |

The four editor files at HEAD matched the blobs on the locally tracked original member 2 branch. The CSS moved from `style/editor.css` to `styles/editor.css`. The empty untracked directory `style/` contains no duplicate file and was left alone. All 17 expected files were tracked before this report. Git showed no unmerged entries or conflict markers.

## Inspection and changes

The audit covered `README.md`, `index.html`, all eleven scripts and all four stylesheets. The following table lists the audit changes. The README, ignore rules and selected screenshots were prepared separately for the frontend merge.

The stylesheet order is main, dashboard, editor, components. Classic scripts at the end of the body load core, sanitizer, storage, documents, UI, auth, sharing, dashboard, collaboration, editor and app. Storage accesses auth at call time. The dashboard and editor register startup listeners before app starts authentication. The four dynamic sharing IDs are created by the share dialog. Static inspection found 63 unique HTML IDs, all 15 referenced project assets present and no external CSS imports. No additional duplicate event registrations, undefined dependencies, infinite loops or selector failures surfaced in the reviewed workflows.

| Modified file | Diagnosis and change |
|---|---|
| index.html | Added an inline icon after the browser's default icon request produced a 404. |
| js/sanitizer.js | Edge serialized text decorations and scripts using CSS properties that disappeared on save. Allow only the supported decoration and vertical alignment values. Ignore inherited non-regex properties. |
| js/editor.js | Move keyboard focus into popups, handle Up, Down, Escape and Tab, restore focus and keep editor shortcuts out of open editor dialogs. Clear leftover menu semantics on color pickers. |
| js/storage.js | A malformed document stopped the entire list loading. Skip unreadable records with a warning, preserve existing seed keys, and fall back for unreadable star and recent preferences. |
| js/ui.js | A failed theme write threw from the editor. Keep the visual change for the tab and report the persistence failure. |
| js/app.js, js/dashboard.js | Remove redundant initial renders, read the document collection once per render and limit editor synchronization to the open record or its star. Remove the unused global render alias, escape role labels and separate list preview words. |
| styles/dashboard.css | List controls exceeded their rows by 8–13 px. Align list columns, stack phone metadata, enlarge small text and reserve space for role badges. |
| styles/editor.css | Remove the phone zoom override and reduce excess menu padding at 360 px. |
| styles/components.css | Improve dark-mode menu, button and validation states. |
| TEST_REPORT.md | New audit record. |

Unmodified application files inspected include `js/auth.js`, `js/collaboration.js`, `js/core.js`, `js/documents.js`, `js/sharing.js` and `styles/main.css`.

## Method and evidence

Playwright Core 1.56.1 drove headless Microsoft Edge 159.0.4402.78 on Windows using disposable browser contexts. Tests ran against Python HTTP on 127.0.0.1 port 8124. A separate Node static server on port 8127 repeated startup and dashboard checks. No application packages were added. Only a disposable copy was permanently deleted via the UI.

The browser runs used clicks, keystrokes, actual clipboard and download checks, DOM and computed-style checks, console and network listeners, and screenshot review. Test scripts also injected concurrent paragraph edits with input events, synthetic paste data, blocked storage, malformed records and failed writes. These simulations exercise application handling. They do not measure multi-device latency or actual disk exhaustion.

The [screenshot gallery](README.md#screenshots) contains five selected captures. The full set of 24 PNGs, test scripts, logs and `print.pdf` remains in the local QA workspace outside Git.

## Results

**44 checks** · 40 passed · 0 failed · 1 blocked · 3 not implemented

G rows cover repository and static checks. A, D, E, S, C, R and U rows cover browser workflows and their limits. M rows reflect source and UI inspection for missing features.

| Test ID | Feature | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| G01 | Branch and contributions | Integrated tree contains four modules | History, ancestry, paths and member 2 blobs verified | PASS |
| G02 | File references and syntax | Assets resolve and scripts parse | 15 local references resolved, all 11 scripts passed node --check, git diff --check clean | PASS |
| A01 | Fresh demo login | Arbaz sees two owned documents | Six new contexts per server each loaded 11 scripts, four sheets and two cards | PASS |
| A02 | Account selection and switching | Selected identity changes visible records | Ayesha owned Research Outline and saw Team Meeting Minutes under Shared. Anosh, Khubaib and custom email login worked | PASS |
| A03 | Session and logout | Reload retains session until sign-out | Reload kept dashboard and document sessions. Sign-out returned to login after another reload | PASS |
| D01 | Navigation and display | Sidebar, home, grid, list and help respond | Views changed, home restored documents and help displayed | PASS |
| D02 | Search | Ctrl+K focuses search, partial title filters, clearing restores list | web found Web Technologies Project, unmatched query cleared, switching reset search | PASS |
| D03 | Sorting | Title ascending and newest dates first | Z test sorted last by name and first by created and modified | PASS |
| D04 | Starred, shared and recent | Lists reflect star, access and opens | Starred showed minutes, shared showed outline, recent went from empty to opened draft | PASS |
| D05 | Creation and opening | New, empty-state and existing cards open | Dashboard and File menu opened new documents, existing cards opened saved bodies | PASS |
| D06 | Rename and duplicate | Reject blank, accept valid title, open a separate copy | Validation displayed, Z test saved and Z test (Copy) opened | PASS |
| D07 | Trash lifecycle | Move, restore and delete a disposable copy | Copy appeared in Trash, returned to My Documents, then disappeared after permanent delete | PASS |
| E01 | Typing and autosave | Title and body survive refresh | QA draft and Hello world reloaded after save | PASS |
| E02 | Text and paragraph styles | Formatting persists | Georgia 18 pt, bold, italic, underline, strike, red, yellow highlight, center and 1.5 spacing survived reload | PASS |
| E03 | Script positioning | Retain superscript and subscript | Both vertical alignment values survived separate reloads | PASS |
| E04 | Structure and alignment | Apply block and list commands | All four alignments, title, headings 1–3, paragraph, bullets, numbering, indent, outdent and clear formatting changed markup | PASS |
| E05 | Undo, redo and clipboard | Reverse edits, copy, paste and cut | Typed character removed and restored. Ctrl+C/V duplicated text. Menu cut, undo and redo changed content | PASS |
| E06 | Shortcuts and counts | Keyboard commands apply and totals match | Ctrl+B/I/U/K/S responded. Hello world showed 2 words and 11 characters. Count dialog and visibility toggle worked | PASS |
| E07 | Links and insertion | Reject invalid address, insert and remove valid link | Blank space rejected, example.com normalized to HTTPS, unlink worked, date and rule inserted | PASS |
| E08 | Tools, help and menu keyboard | Toggle spellcheck and reach commands | Spellcheck property toggled, shortcuts and About opened, Enter/Down/Enter reached Rename | PASS |
| E09 | HTML and text export | Both files include edited text | Both downloads read back with expected names and content | PASS |
| E10 | Print command and stylesheet | Invoke print and isolate body | Intercepted window.print, checked print-media text and generated a PDF | PASS |
| E11 | Native print dialog and paper output | Verify OS print and physical output | Headless test used PDF and a print spy. No printer interaction | BLOCKED |
| S01 | Share and copy | Owner can invite viewers and editors and copy URL | Toolbar and card dialogs worked. Clipboard matched document URL. Editor copy also matched | PASS |
| S02 | Viewer restrictions | Prevent typing and formatting | Body noneditable, title read-only, toolbar hidden, attempted typing and Ctrl+B left text unchanged | PASS |
| S03 | Request and approval | Viewer becomes editor after approval | Owner allowed request and Anosh typed in the same tab | PASS |
| S04 | Owner controls | Other users lack owner card actions | Viewer and editor menus excluded management. Direct ownerChange calls for trash, rename and share rejected for editor | PASS |
| S05 | Private, public and revoke | Individual permissions take priority and private access can be revoked | Explicit Viewer overrode public Editor. Removal restored public access. Public view/edit changed live, restricting returned uninvited users to dashboard | PASS |
| S06 | Private access request | Uninvited user can request access and owner can deny | Private URL offered request and Deny cleared the request | PASS |
| S07 | Paste sanitization | Keep safe text and supported style only | Script, handler, unsafe URL and unsupported positioning stripped. Synthetic paste retained clean red text | PASS |
| C01 | Presence and synchronization | Same-profile tabs show peer and updates | Arbaz saw Anosh, two online, peer caret and typed punctuation | PASS |
| C02 | Concurrent independent changes | Preserve both paragraphs | Both tabs converged to First and Second | PASS |
| C03 | Overlapping changes | Retain both drafts privately on conflict | Mine and Other survived in separate documents. Recovery had restricted access, no invitees or requests | PASS |
| R01 | Storage unavailable | Work temporarily with notice | Simulated blocked localStorage showed temporary status after editing | PASS |
| R02 | Failed write and retry | Keep draft available until retry | Unsaved status appeared, Ctrl+S after recovery persisted text, theme change produced no unhandled exception | PASS |
| R03 | Unreadable data | Preserve damaged key and display healthy documents | Three healthy cards remained, warning shown, malformed welcome value unchanged after reseeding | PASS |
| U01 | 1920×1080 and 1366×768 | No page or list overflow | Light and dark grid, list, editor and sharing checks fit | PASS |
| U02 | 1024×768 and 768×1024 | Keep controls inside rows | No outer or list overflow, formatting toolbar scrolls internally | PASS |
| U03 | 390×844 and 360×800 | Compact sidebar and usable actions | Both themes fit, shared and home navigation worked, 360 px toolbar reached bold and right alignment | PASS |
| U04 | Theme and zoom | Persist theme and change actual scale | Dark mode survived reload, light mode restored, 150% computed as 1.5 at 360 and 1366 | PASS |
| U05 | Dialog keyboard | Tab stays inside modal and Escape dismisses | Share focus check and dismissal worked at six sizes in both themes. Link dialog accepted Tab and Shift+Tab | PASS |
| M01 | Version history | Browse and restore older versions | Revision counter and conflict copies only | NOT IMPLEMENTED |
| M02 | Comments | Add and resolve discussion | No comment model or controls found | NOT IMPLEMENTED |
| M03 | Suggestions | Accept or reject proposed edits | No suggestion mode found | NOT IMPLEMENTED |

## Failures, remaining issues and limits

The initial run exposed the formatting, zoom, list, keyboard, icon and storage defects described above. A later dashboard run logged intermittent localhost connection refusals for dashboard.js and collaboration.js, followed by an undefined dashboard reference. The cause was not established. The complete dashboard flow and six fresh loads per server subsequently passed on both ports. No unresolved repeatable failure remained in the tested flows. A browser refresh cannot restore formatting stripped by a prior build.

This assessment covers Edge at simulated viewport sizes. It does not certify physical touch devices, other browser engines, screen readers, all contrast combinations, native spellcheck quality or stress loads. Formatting uses browser editing commands. The toolbar scrolls horizontally on smaller screens. Owner-only dashboard renaming coexists with editable titles for collaborators in the editor. Confirm that role policy before implementing backend permissions.

Sessions are demo identities. Documents, invitations and permissions are local to the browser profile and origin. A copied URL alone cannot transfer data to another device. Same-origin browser tabs exchange saved revisions and approximate cursor positions. Wait for a save before closing. Private recovery copies require manual reconciliation. Local data has no server backup, and skipped malformed records require separate recovery.

## Run and demonstration

Open PowerShell in the repository root containing `index.html` and run the local server.

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Open [NovaDoc locally](http://127.0.0.1:8000/) in Edge. Use one hostname and port for every tab. Start as Arbaz, create and format a disposable document, wait for the saved indicator and refresh. Invite `anosh@example.com` as Viewer. Paste the link into an independently opened tab in the same profile and select Anosh. Request editing, reopen Share as Arbaz, approve, then edit separate paragraphs. Use `Ctrl+C` in the server terminal to stop it.

## Backend requirements and merge decision

ASP.NET Core will need verified identity, authorization on every operation, server-side HTML sanitization, durable records and backups, revocable invitations and links, revision checks, and authenticated real-time synchronization such as SignalR. Define title permissions and recovery rules, convert storage callers to async APIs and add integration tests for concurrent writes and access changes.

For the agreed frontend scope, review these changes, refresh remote references and inspect the integration-to-main pull request before merging. Recheck any intervening commits. The unimplemented review features and physical print check remain outside the verified demo.

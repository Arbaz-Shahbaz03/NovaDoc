# NovaDoc | Frontend demonstration

Plain HTML, CSS and JavaScript. No build, npm packages, passwords or API keys required.

## Start locally

Combine the contents of all four PUSH folders at the repository root. The four contributions depend on each other. Open a terminal beside index.html and run one of these commands.

- Windows with Python installed — `py -m http.server 8000 --bind 127.0.0.1`
- Linux or macOS — `python3 -m http.server 8000 --bind 127.0.0.1`

Open http://127.0.0.1:8000/ in a recent Chrome or Edge browser. Use the same port and hostname in every tab. VS Code Live Server on localhost is also suitable. Avoid opening index.html by double-clicking. Localhost enables browser locks, clipboard and shared storage.

## Class walkthrough

1. Choose Arbaz. Create a document, name it, enter text, select it and apply a font, size, bold and bullets. Wait for the save status and refresh.
2. Go back. Search by title, try both layouts, sort and star a card. Open ⋮ to rename, duplicate or move it to Trash. In Trash use ⋮ for Restore or Delete forever.
3. Open Share from an owned document or its card. Invite anosh@example.com as Viewer and copy the link. Invitations are local. The interface sends no messages.
4. Open a fresh tab in the same browser profile. Paste the link and choose the Google demo account for Anosh. If the tab already has a session, return to the dashboard, switch accounts from the avatar and paste the link again. Verify Shared with Me and View only.
5. Request edit access. In the owner's tab reopen Share and approve. Edit separate paragraphs in the two tabs. Watch the names, carets and saved changes. Simultaneous incompatible changes create a private recovery copy. Wait for saves before closing tabs.
6. Change General access to public view or edit. Test a third account, then restrict the link and revoke invitations. Individual roles take precedence over public access. Removing an invitation leaves public access in effect. Return to Private for invite-only access.
7. Test themes, account switching and sign-out from the avatar. Check 390, 768 and 1366 pixel layouts. Use Tab and Escape in dialogs.

## Scope and data

This is a local UI prototype. Anyone can select a demo identity. Use fictitious data only. No real Google authentication or server-enforced security is present. Data lives under nova.v2 in this browser and origin. Older demo keys are untouched. Clearing site data removes these documents. Private copies, stars and recently opened dates are account-specific. A blocked storage environment only keeps temporary changes in one tab.

The storage event syncs saved changes. BroadcastChannel carries approximate peer carets and presence. Browser locks serialize saves where available. Independent text changes can merge. Overlapping text or incompatible structures can create a recovery copy. This is a local demonstration, with no cross-device sync or full collaborative editing engine.

## Integration and next phase

- Khubaib owns navigation, previews, account selection and dashboard rendering.
- Ayesha owns rich text, sanitization, access modes, presence and caret rendering.
- Anosh owns document actions, permission checks, revisions and storage.
- Arbaz owns index.html, shared styles, dialogs, sharing, startup and QA.

Use the script order in index.html. Review the four branches together before demonstrating main. The ASP.NET Core phase still needs real Google OpenID Connect, identity-based authorization on every request, server-side sanitization, persistent documents and permissions, share links, and SignalR with conflict handling. Convert synchronous reads and callers to async API calls as part of that phase.

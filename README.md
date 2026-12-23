# Audit Go

Audit Go is a step by step field audit app for mobile homes, made for an iPad. It is a plain web app: no server, no account, no build step. Audits, photos and signatures are saved on the iPad and nothing is sent anywhere unless someone saves or shares a file.

It is a prototype. Use made-up customers only until the program says otherwise.

## What is here

| Folder | What it holds |
| --- | --- |
| `docs/` | The app itself. This is the only folder a web host needs. |
| `docs/app.js` | The audit: every step, the scope and pricing, reports and exports |
| `docs/data.js` | Measures, prices, walk-away and health and safety lists |
| `docs/trm.js` | Savings calculations |
| `docs/editor.js` | The app editor: questions, sections, steps, charts, tabs, pictures, looks and layouts |
| `docs/host.js` | Everything that depends on where the app runs: saving files, settings, the program file, updates |
| `docs/sw.js` | Keeps the app on the iPad so it opens with no signal. Written by `npm run stamp`. |
| `docs/config.json` | The program settings every iPad gets. Empty means the built-in prices. |
| `tools/` | Makes the version number and the offline file list |
| `test/` | Automatic tests |

## Run it on a computer

```
npm install
npm start
```

Then open http://localhost:8080. On a computer the program settings show without switching them on.

## Test it

```
npm test
```

The tests open the app in a simulated browser and do what a person would: fill in a full audit with no signal, reserve it, test out, sign and submit, delete an audit and get it back, load an older backup, and save every file. They also check that every file is on the offline list and that the app works from a subfolder address. They do not replace a try on a real iPad, because a simulated browser has no camera, keyboard or share sheet.

## After changing anything in `docs/`

```
npm run stamp
```

This gives the app a new version. iPads that already have it see "A new version of the app is ready" the next time they open it with signal, and keep their audits. `npm test` fails if this step was missed.

## Put it on an iPad

1. Open the app's address in Safari, with signal.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the new icon and wait for "Ready to open with no signal" under **About this app**.
4. Under **About this app**, tap **Load program file** and pick the program file.

Start audits from the Home Screen icon. Safari and the Home Screen app keep separate storage, so an audit started in one does not show in the other. A full backup moves audits between them, or to another iPad.

## The program file

The program's terms, ally list, logos and known equipment are not in this repository. They are in one JSON file that the program owner keeps, and that is loaded once on each iPad. Without it the app runs as a practice copy, with a banner that says so.

Never add the program file, a backup, an audit package or a workbook here. `.gitignore` catches the usual names, but check before each commit.

## Settings

There is no sign-in, so the app cannot know who is using it. That leads to these rules:

- **Owner tools** at the end of Settings shows the **App editor** and **Program settings** on that iPad.
- Changes made under **Program settings** in the app stay on that one iPad.
- Changes published in the **App editor** stay on that one iPad too.
- The official settings are `docs/config.json`: prices, and the layout with its pictures. Only someone who can change this repository can change them. To update them, save the settings file from the app, put it here as `docs/config.json`, and commit. iPads pick it up the next time they have signal, and no new stamp is needed.

An audit keeps the prices it was locked with, whatever changes later.

## Passcode

Each iPad can have its own four-digit passcode, chosen on the first open or later in **Settings**. The app asks for it on every open and after a while away. It is never sent anywhere and never in this repository: the iPad keeps only a salted check of it.

It keeps other people out of the app on that iPad. It does not scramble the saved audits, so the iPad's own passcode should stay on too. A forgotten passcode is replaced after a 10 minute wait, and the audits stay as they were.

## Name, logos and terms

- **The name and the copyright line** are set in one place, near the top of `docs/gate.js`. The app editor can also change them on one iPad. An icon that is already on a Home Screen keeps its old name and picture until it is removed and added again. Back up every audit first.
- **Partner logos** are not in this repository. They come from the program file, and a small floating banner, the loading screen, the welcome and the reports show them once it is loaded. Another program can use its own logos the same way.
- **The terms of use** are shown once on each iPad, before the first welcome, and stay readable in **Settings**. They are a draft for a company to review, not legal advice. The wording is in `docs/gate.js`. Raising the `TV` number there makes every iPad ask again.

## Hosting

Any host that serves `docs/` over https works, at the top of an address or in a subfolder. On GitHub Pages: **Settings, Pages, Deploy from a branch, field-audit-app, /docs**. A free account can turn Pages on only while the repository is public. Anyone with the address can open a page hosted there, even when the repository is private, so check what is in `docs/` first. The app asks search engines not to list it, which is a request and not a lock.

For a real sign-in in front of the app, host the same `docs/` folder behind a service that checks who is opening it, such as Cloudflare Access.

## Known limits

- Audits live on one iPad. There is no shared list between iPads.
- Deleting the Home Screen icon deletes its audits. Save a full backup first.
- Safari can clear the storage of a site that is not on the Home Screen after a while without use.
- The savings figures come close to the program's tool but do not match it on every measure.

## Fonts

Inter and Outfit, both under the SIL Open Font License. The licenses are in `docs/fonts/`.

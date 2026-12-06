# Old Testament Genealogy

An interactive guide to the people of the Old Testament: an 850-person family tree, who married whom, the kings of Israel and Judah, prophets, the twelve tribes, a map of journeys, a timeline, a relationship finder and a quiz. It works offline once installed.

## Get it

**Android:** download the latest APK:
https://github.com/COURAGEOUS1234/OTGenealogy/releases/download/latest/OTGenealogy.apk

Open the file on your phone and allow installs from your browser or Files app when asked. Each new build installs over the last one. On Samsung phones you may need to turn off Auto Blocker for a moment (Settings → Security and privacy → Auto Blocker), and Play Protect may warn about an unknown developer: choose "Install anyway".

**Web:** https://courageous1234.github.io/OTGenealogy/ (on a phone, use "Add to home screen" to install it).

## What's inside

| Tab | What it shows |
|---|---|
| Tree | Collapsible family tree from Adam, with spouses beside each name; tap anyone for a biography, name meaning, parents, children, places and Bible references |
| Connect | The shortest chain of parents, children and marriages between any two people, and what to call the relationship |
| Map | A hand-drawn map of the ancient Near East with 75 places and 70 people's journeys |
| Kings | Every ruler with kingdom, capital, dates, length of reign and the Bible's verdict, plus prophets and the kings they spoke to |
| Tribes | Each tribe's blessing, land, famous members and fate |
| Timeline | Lifespans and reigns by era, a "who was alive" slider and a lifespan chart |
| Marriages | Every recorded marriage with its children, and all the women in the tree |
| Quiz | Ten generated questions per round |
| Saved | People you star and private notes (kept on your device only) |

Coverage: the main genealogies of Genesis, Exodus, Numbers, Ruth, Samuel, Kings, 1 Chronicles 1–9, Ezra, Nehemiah and Esther, plus Matthew 1 and Luke 3. It is not every one of the roughly 3,000 names in the Old Testament. Dates are approximate (Hebrew text of Genesis, early-Exodus chronology, Thiele for the kings). Biographies, name meanings and map positions were written for this app and are worth checking against the text before quoting.

## How it's built

- `src/index.html` – the whole app as a single page (HTML, CSS, data and JavaScript; uses d3 for the tree).
- `scripts/build-web.mjs` – makes `www/`: swaps CDN assets for local copies (d3, fonts), adds the web manifest and an offline service worker.
- `scripts/make-icons.py` – draws the app icon and splash screen at every size.
- `android/` – a [Capacitor](https://capacitorjs.com) project that wraps `www/` as an Android app (`com.gabrielmutseriwa.otgenealogy`).
- `.github/workflows/build.yml` – on every push to `main`, builds the APK, publishes it to the `latest` release and deploys the web version to GitHub Pages.

### Build it yourself

```bash
npm ci
npm run build              # web app in www/
npx cap sync android       # copy it into the Android project
cd android && ./gradlew assembleDebug
```

Android builds need JDK 17 and the Android SDK. The debug keystore is committed on purpose so every build has the same signature; a Play Store release would need its own upload key.

# Store Listing Counter

A small Chrome extension that counts your Google Play and App Store listing text against each store's character limits while you write, and flags common problems before the console rejects them.

![Store Listing Counter, Google Play tab](store/screenshot-1-1280x800.png)

## What it does

- **Live counters** for every listing field, with a bar that turns amber near the limit and red when you go over.
- **Google Play title checks**: flags ranking or promotional words ("best", "top", "#1", "free", "sale"), emoji, repeated special characters and all capitals in the app name, which Google Play's metadata policy does not allow.
- **App Store keyword checks**: finds repeated keywords, spaces after commas that eat into the 100 characters, and words you already use in the app name or subtitle.
- **Copy buttons** for each field, so the text goes into the console unchanged.
- **Drafts are saved on your computer** and are still there the next time you open the popup.

No permissions, no account, no tracking. Nothing you type leaves your browser.

## Limits it checks

| Store | Field | Limit |
|---|---|---|
| Google Play | App name | 30 |
| Google Play | Short description | 80 |
| Google Play | Full description | 4,000 |
| Google Play | Release notes | 500 |
| App Store | App name | 30 |
| App Store | Subtitle | 30 |
| App Store | Promotional text | 170 |
| App Store | Keywords | 100 |
| App Store | Description | 4,000 |
| App Store | What's New | 4,000 |

Characters are counted as you see them (an emoji or an accented letter is one character). If a console ever disagrees with the count, the console wins: please open an issue.

## Install

- **Chrome Web Store**: link coming once the listing is approved.
- **From source**: download this repository, open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick the folder.

## Privacy

The extension has no permissions and makes no network requests. Drafts are stored in the extension's own local storage on your computer and are removed when you clear them or uninstall the extension. See [PRIVACY.md](PRIVACY.md).

## About

Made by [AppVion Studio](https://appvionstudio.com/), a mobile app studio in Multan, Pakistan, building [native Android](https://appvionstudio.com/android-app-development.html) and [Kotlin Multiplatform](https://appvionstudio.com/services/kotlin-multiplatform-development/) apps for businesses. We wrote this because we fill in these fields for every app we ship.

Issues and pull requests are welcome.

## Licence

MIT, see [LICENSE](LICENSE).

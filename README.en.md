<div dir="ltr">

<div align="center">
<a href="https://amirhosseinbrooklyn.github.io/FalGir/"><img src="assets/readme/banner.png" width="100%" alt="Fal-e Hafez · Open the Divan"></a>
<h1>FalGir</h1>
<p>Hold a question in mind. Open the Divan and listen to a ghazal.</p>
<p dir="ltr">
<a href="https://amirhosseinbrooklyn.github.io/FalGir/"><img src="https://img.shields.io/badge/Open-Divan-bb044b?style=flat-square&logo=githubpages&logoColor=white" alt="Live demo"></a>
<a href="https://github.com/AmirhosseinBrooklyn/FalGir/releases/tag/v1.0.0"><img src="https://img.shields.io/github/v/release/AmirhosseinBrooklyn/FalGir?style=flat-square&logo=github&logoColor=white" alt="Latest release"></a>
<a href="https://github.com/AmirhosseinBrooklyn/FalGir/actions/workflows/deploy.yml"><img src="https://img.shields.io/github/actions/workflow/status/AmirhosseinBrooklyn/FalGir/deploy.yml?style=flat-square&logo=githubactions&logoColor=white" alt="Pages"></a>
<a href="LICENSE"><img src="https://img.shields.io/github/license/AmirhosseinBrooklyn/FalGir?style=flat-square" alt="License"></a>
<a href="https://github.com/AmirhosseinBrooklyn/FalGir/commits/main/"><img src="https://img.shields.io/github/last-commit/AmirhosseinBrooklyn/FalGir?style=flat-square&logo=git&logoColor=white" alt="Last commit"></a>
<a href="https://github.com/AmirhosseinBrooklyn/FalGir"><img src="https://img.shields.io/github/stars/AmirhosseinBrooklyn/FalGir?style=flat-square&logo=github&logoColor=white" alt="Stars"></a>
</p>
<p><a href="https://amirhosseinbrooklyn.github.io/FalGir/"><b>Live demo</b></a> · <a href="README.md">فارسی</a> · <a href="https://github.com/AmirhosseinBrooklyn/FalGir/releases/tag/v1.0.0">Release notes</a></p>
</div>

## A moment with Hafez

FalGir brings the Persian tradition of consulting the Divan of Hafez to the web. Each of the 495 ghazals comes with a recitation, an interpretation and a reading of what the poem might mean for your question. This complete redesign uses plain HTML, CSS and JavaScript, needs no build step and can be installed for offline reading.

<p align="center" dir="ltr"><img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5"> <img src="https://img.shields.io/badge/CSS3-663399?style=flat-square&logo=css&logoColor=white" alt="CSS3"> <img src="https://img.shields.io/badge/JavaScript-323330?style=flat-square&logo=javascript&logoColor=white" alt="JavaScript"> <img src="https://img.shields.io/badge/PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA"></p>

## Inside the Divan

<p align="center">
<img src="assets/readme/home-light.png" width="49%" alt="Light home">
<img src="assets/readme/home-dark.png" width="49%" alt="Dark home">
</p>
<p align="center"><img src="assets/readme/result.png" width="100%" alt="Ghazal and interpretation"></p>
<p align="center">
<img src="assets/readme/mobile.png" width="26%" alt="Phone view">
<img src="assets/readme/card.png" width="45%" alt="Night reading card">
</p>

## Features

- Open a 3D book and hear the pages turn.
- Read the interpretation and result while listening. Control playback from the lock screen.
- Share a card with a caption linking back to the same reading.
- Choose 4:5, 3:4 or 9:16 and a theme (Night, Pomegranate, Paper, Slate or Leather & Gold). Zoom, download or copy.
- Print the complete reading on A4.
- Link to any reading with `?g=N`, like [ghazal 42](https://amirhosseinbrooklyn.github.io/FalGir/?g=42).
- Search by word or ghazal number.
- Revisit the last ten readings stored on your device.
- Switch between light and dark themes built from four colors.
- Install the PWA to read offline after the first visit. Audio streams online.
- Keyboard shortcuts, screen reader labels, WCAG AA contrast and reduced motion support.

## Design

<p dir="ltr"><img src="https://img.shields.io/badge/Navy-00193e-00193e?style=flat-square" alt="Navy #00193e"> <img src="https://img.shields.io/badge/Pomegranate-bb044b-bb044b?style=flat-square" alt="Pomegranate #bb044b"> <img src="https://img.shields.io/badge/Slate-70747f-70747f?style=flat-square" alt="Slate #70747f"> <img src="https://img.shields.io/badge/Mist-c3c8d6-c3c8d6?style=flat-square" alt="Mist #c3c8d6"></p>

Vazirmatn sets the headings and text. IranNastaliq carries the poetry and title.

## Run locally

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000>. To rebuild `data/divan.js` from `data/hafez.json`, run `python3 tools/build_data.py`.

## Deployment

With GitHub Actions selected as the Pages source, each push to `main` publishes the site and makes social preview URLs absolute.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Take a fal |
| `/` | Search |
| `M` | Toggle sound effects |
| `Esc` | Close |

## Credits and license

| Item | Source | License |
| --- | --- | --- |
| Original project | [FalGir](https://github.com/0xramin/FalGir) · 0xramin | MIT |
| Ghazals and interpretations | [HafezFaalDatabase](https://github.com/mahmoud-eskandari/HafezFaalDatabase) · mahmoud-eskandari | Hafez’s poems are public domain |
| Recitations | [FalGir](https://github.com/0xramin/FalGir) · `audio/` | No separate license listed |
| IranNastaliq | Supreme Council of Information and Communication Technology of Iran | Free for public use |
| Vazirmatn | Saber Rastikerdar | [SIL OFL 1.1](assets/fonts/OFL-Vazirmatn.txt) |
| Potk | © Mahdi Ershadi | Excluded. Vazirmatn is used instead. |
| Page turns | [Book Flip Sounds](https://opengameart.org/content/book-flip-sounds) · Voltiment555 | CC0 |
| Cover photo | Project owner | — |

Released under the MIT license — see [LICENSE](LICENSE).

Thank you, 0xramin, for sharing the original FalGir.

</div>

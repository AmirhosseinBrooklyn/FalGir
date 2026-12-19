<div dir="ltr">

<div align="center">
<a href="https://amirhosseinbrooklyn.github.io/FalGir/"><img src="assets/readme/banner.png" width="100%" alt="Fal-e Hafez · Open the Divan"></a>
<h1>FalGir</h1>
<p>Hold a question in mind. Open the Divan and listen to a ghazal.</p>
<p dir="ltr">
<a href="https://amirhosseinbrooklyn.github.io/FalGir/"><img src="https://img.shields.io/badge/Open-Divan-bb044b?style=flat-square&logo=githubpages&logoColor=white" alt="Live demo"></a>
<a href="https://github.com/AmirhosseinBrooklyn/FalGir/releases/tag/v1.0.0"><img src="https://img.shields.io/github/v/release/AmirhosseinBrooklyn/FalGir?style=flat-square&logo=github&logoColor=white" alt="Latest release"></a>
<a href="https://github.com/AmirhosseinBrooklyn/FalGir/actions/workflows/deploy.yml"><img src="https://img.shields.io/github/actions/workflow/status/AmirhosseinBrooklyn/FalGir/deploy.yml?style=flat-square&logo=githubactions&logoColor=white" alt="Pages"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0--only-00193e?style=flat-square" alt="AGPL-3.0-only"></a>
<a href="https://github.com/AmirhosseinBrooklyn/FalGir"><img src="https://img.shields.io/github/stars/AmirhosseinBrooklyn/FalGir?style=flat-square&logo=github&logoColor=white" alt="Stars"></a>
</p>
<p><a href="https://amirhosseinbrooklyn.github.io/FalGir/"><b>Live demo</b></a> · <a href="README.md">فارسی</a> · <a href="https://github.com/AmirhosseinBrooklyn/FalGir/releases/tag/v1.0.0">Release notes</a></p>
</div>

## 📖 A moment with Hafez

FalGir brings the Persian tradition of consulting the Divan of Hafez to the web. Each of the 495 ghazals comes with a recitation, an interpretation and a reading of what the poem might mean for your question.

<p align="center" dir="ltr"><img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5"> <img src="https://img.shields.io/badge/CSS3-663399?style=flat-square&logo=css&logoColor=white" alt="CSS3"> <img src="https://img.shields.io/badge/JavaScript-323330?style=flat-square&logo=javascript&logoColor=white" alt="JavaScript"> <img src="https://img.shields.io/badge/PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA"></p>

## 🖼️ Inside the Divan

<p align="center">
<img src="assets/readme/home-light.png" width="49%" alt="Light home">
<img src="assets/readme/home-dark.png" width="49%" alt="Dark home">
</p>
<p align="center"><img src="assets/readme/result.png" width="100%" alt="Ghazal 42, its interpretation and audio player in dark mode"></p>

## ✨ Features

- **Read and listen** — Turn the pages of a 3D Divan with recorded page sounds. Read each poem alongside its interpretation and control the recitation from your lock screen.
- **Find a poem** — Search by word or number. Your last ten readings stay on your device.
- **Share a reading** — Each ghazal has a permanent link, like [ghazal 42](https://amirhosseinbrooklyn.github.io/FalGir/?g=42). The link travels with the card in its caption.
- **Make a card or print a copy** — Choose 4:5, 3:4 or 9:16 and one of five themes (Night, Pomegranate, Paper, Slate or Leather & Gold). Zoom, copy or download the card, or print the full reading on A4.
- **Read offline** — Install FalGir or return in your browser after the first visit. Poems and interpretations work offline. Audio requires an internet connection.
- **Accessibility** — Keyboard shortcuts, screen reader labels, WCAG AA contrast and reduced motion support.

## 🎨 Design

These four swatches show the site’s shared palette for light and dark modes.

<p dir="ltr"><img src="https://img.shields.io/badge/Navy-00193e-00193e?style=flat-square" alt="Navy #00193e"> <img src="https://img.shields.io/badge/Pomegranate-bb044b-bb044b?style=flat-square" alt="Pomegranate #bb044b"> <img src="https://img.shields.io/badge/Slate-70747f-70747f?style=flat-square" alt="Slate #70747f"> <img src="https://img.shields.io/badge/Mist-c3c8d6-c3c8d6?style=flat-square" alt="Mist #c3c8d6"></p>

Potk sets the headings and buttons, Vazirmatn the body text, and IranNastaliq the poetry and title.

## 💻 Run locally

From the repository root, start a local server with Python 3. No dependencies or build step are required.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

[Open FalGir](http://127.0.0.1:8000/) in your browser. Press `Ctrl+C` to stop the server.

Only after editing `data/hafez.json`, run `python3 tools/build_data.py` to regenerate `data/divan.js`.

## ⌨️ Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Take a fal |
| `/` | Search |
| `M` | Toggle sound effects |
| `Esc` | Close |

## 📜 Credits and license

| Item | Source | License |
| --- | --- | --- |
| Original project | [FalGir](https://github.com/0xramin/FalGir) · 0xramin | [MIT](LICENSE-MIT) |
| Ghazals and interpretations | [HafezFaalDatabase](https://github.com/mahmoud-eskandari/HafezFaalDatabase) · mahmoud-eskandari | Hafez’s poems are public domain |
| IranNastaliq | Supreme Council of Information and Communication Technology of Iran | Free for public use |
| Vazirmatn | Saber Rastikerdar | [SIL OFL 1.1](assets/fonts/OFL-Vazirmatn.txt) |
| Page turns | [Book Flip Sounds](https://opengameart.org/content/book-flip-sounds) · Voltiment555 | CC0 |

### Using FalGir in your project

If you use code from this redesign, you must comply with the [AGPL-3.0-only license](LICENSE) and the [attribution requirement](NOTICE). **Keep the FalGir name and the link to the [project repository](https://github.com/AmirhosseinBrooklyn/FalGir).** If users interact with your modified version over a network, prominently offer them free access to the complete corresponding source for that version.

[Potk](https://fontiran.com/fonts/potk), designed by Mahdi Ershadi, is licensed separately. Please purchase the appropriate license for your project from [Font Iran](https://fontiran.com/fonts/potk).

---

## 💬 Contribute to FalGir

Found a bug or have an idea? [Open an issue](https://github.com/AmirhosseinBrooklyn/FalGir/issues/new/choose). If you’ve already made a change, [send a pull request](https://github.com/AmirhosseinBrooklyn/FalGir/compare).

We welcome your ideas and contributions.

</div>

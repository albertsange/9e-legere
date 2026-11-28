# Assembly guides

Printable, illustrated manufacturing guides for the items that members can make themselves, in the five languages of the site.

- `build_guide.py` renders the guide (HTML pages with inline SVG drawings) to PDF with headless Chrome and writes a JPEG of the cover for the website. Run `python3 tools/manuals/build_guide.py` (all languages) or pass language codes.
- `guetres_content.py` holds every text of the gaiter guide, one dictionary per language.
- `guide.css` is the print stylesheet (A4).
- `export_pieces.js` exports the pattern pieces from `site/gaiters.js` to `pieces.json`, so that the drawings follow the real pattern. Run it with Node after any change to the pattern.
- `leg-hun.svg` and `leg-plain.svg` are the measuring figures of the website.
- `assets/` contains the Dépôt de la Catalogne and horn emblems; `fonts/` the SIL Open Font License fonts of the site (IM Fell French Canon SC, Alegreya, Alegreya Sans SC).

Output: `site/docs/<item>-guide-<lang>.pdf` and `.jpg`. The section structure shared by all guides is described in the project document `claude/manual-template.md`.

The method of the gaiter guide is adapted from "45eme Gaiters – Instructions version 5, with method using mock gaiter to create patterns" by P. Timm (45e Régiment d'Infanterie de Ligne, 2022).

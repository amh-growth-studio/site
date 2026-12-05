# andrea-site

Personal site for Andrea Moskovljevic Haddad. A plain static site: no build step, no dependencies.

## Files

- `index.html` – the whole page: HTML, CSS and JavaScript in one file
- `images/` – event photos and the gallery photo
- `logo/` – favicon and monogram (SVG)
- `objects/` – the cut-out photos that follow the cursor in the hero
- `.nojekyll` – tells GitHub Pages to serve the files exactly as they are

## Edit it later

1. Open `index.html` in any code editor (VS Code is fine).
2. Search for the text you want to change, edit it and save.
3. Preview by double-clicking `index.html`, or run `python3 -m http.server` in this folder and open http://localhost:8000.
4. Commit and push. GitHub Pages republishes in about a minute.

Where things are in `index.html` (search for these words):

- Story text: `id="typed"`
- Stats row: `data-count`
- Client cards: `id="clients"`; school cards: `id="teaching"`
- Speaking badges: `id="speaking"`
- Contact form: `id="contactForm"`
- Swap a photo: replace the file in `images/` with the same file name, or change the `src`.

## Publish on GitHub Pages

1. Create a new repository on github.com (for example `andrea-site`, public).
2. Upload all files from this folder to the repository root, so `index.html` is at the top level.
3. In the repository go to Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", branch `main`, folder `/ (root)`, and save.
4. After a minute the site is live at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

### Use your own domain

1. In Settings, Pages, "Custom domain", enter your domain (for example `www.yourdomain.com`) and save. GitHub creates a `CNAME` file in the repository.
2. At your domain registrar, add the DNS records GitHub lists in its custom domain guide (a `CNAME` record for `www`, and `A` records for the bare domain).
3. When the check passes, tick "Enforce HTTPS".

## Before you go live

- **Contact form.** It is preview-only right now: submitting shows a message but sends nothing. Connect a form service (Formspree, Basin or similar). Create a form there that forwards to your email, then set the form's `action` to the endpoint it gives you and replace the submit handler at the bottom of `index.html`.
- **Fonts.** The page loads Archivo, Instrument Sans, Bodoni Moda, Fragment Mono and Cutive Mono from Google Fonts.
- **Photo credits.** The footer lists the credits for the cut-out objects. Keep them if you keep those images.
- **Client names and quotes.** Check you are happy to show the client names and recommendations publicly.

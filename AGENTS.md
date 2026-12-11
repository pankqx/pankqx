# AGENTS.md: K S Pankaj — portfolio site and GitHub profile README

Instructions for AI coding agents (Claude Code, Codex, Cursor, Copilot and others) working in this repository. People can read it too.

## What this is
This repo is two things: the GitHub profile README (README.md, shown on github.com/pankqx) and the portfolio site served at https://pankqx.github.io/pankqx/. The site is aimed at recruiters first and also carries the Freelance section (services, client work, reviews, hire-me form).

## Stack
Plain HTML, CSS and JavaScript (no framework, no build step). Every drawing is hand-written SVG. Resumes are LaTeX sources in `resume/`. Hosted on GitHub Pages.

## Run it
```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Deploy
Push to `main`; GitHub Pages serves the repo root.

## Layout
- `.github/`: GitHub Actions (build / deploy)
- `assets/`: images, fonts and other assets
- `blog/`: blog posts
- `resume/`: LaTeX resume sources
- `v2/`: trial second version of the site

## Project rules
- Pankaj edits this site himself in VS Code. Keep content in the HTML files and keep the `<!-- ✏️ EDIT: ... -->` comment markers so he can find each section.
- No phone number or WhatsApp anywhere on the site or in the resumes. Contact is email, LinkedIn and the contact form only.
- Write site copy in simple, human English. Do not call him a founder; say built or developed.
- Reviews and testimonials must be real quotes from real clients that Pankaj has given you. Never invent a review, a name, a rating or a client.
- Keep the ASCII loader (about 4 seconds) and the visitor counter in the footer.

## Owner rules (same in every one of Pankaj's repos)

### Git identity: hard rule
- Author every commit as the owner only:
  ```bash
  git config user.name "Pankaj"
  git config user.email "pankqx@gmail.com"
  ```
- Never commit with `17rhytms@gmail.com` or any other email.
- No `Co-Authored-By` lines, no "Generated with ..." lines, no AI or tool names and no session links in commit messages, PR titles or PR descriptions.
- Small commits with plain messages that say what changed. Never push a broken build to `main`.

### Safety
- Never commit secrets: `.env` files, API keys, tokens, service-role keys, passwords. Keep `.env.example` (if any) up to date with the names only.
- Do not commit `node_modules/`, build output, caches or editor junk.
- Do not add a dependency without saying what it does and why it is needed.

### Working with Pankaj
- Pankaj rebuilds and extends these projects himself with his private build guides. When he asks how something works or asks for help with a step, explain it in plain English and give a hint first. Write the full solution only when he asks for it.
- Prefer readable code over clever code. Add a short comment where the reason is not obvious.
- Update the README when setup or behaviour changes.

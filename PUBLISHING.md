# Publish ChaTin Karaoke to GitHub Pages

This repository contains a static, client-side site you can host with GitHub Pages. The included workflow (GitHub Actions) will publish the repository contents to a `gh-pages` branch automatically when you push to your default branch (assumed `main`).

Steps to publish

1. Add and commit the CI/files (if you haven't already):
   git add .github PUBLISHING.md .nojekyll
   git commit -m "Add GitHub Pages deploy workflow"
   git push

2. After the workflow completes (check the Actions tab), a `gh-pages` branch will be created containing the published site.

3. Enable GitHub Pages (one time per repo):
   - Go to your repository on GitHub.
   - Settings -> Pages (left sidebar).
   - Under "Source", choose "gh-pages branch" and "root" (if not already set).
   - Save. The site URL will be shown (typically https://<your-username>.github.io/<repo-name>/).

Notes and tips

- Workflow trigger branch:
  - The workflow is configured to run on push to `main`. If your default branch is `master` or another name, edit `.github/workflows/gh-pages.yml` and change the `branches` value.

- What is published:
  - The action copies the repository contents to the `gh-pages` branch. If you prefer only a subset (for example a `docs/` folder or a build output), change `publish_dir` in the workflow to point to that directory.

- Custom domain:
  - If you use a custom domain, add a `CNAME` file at the repository root (or in the published directory). The workflow will publish it to `gh-pages`. Then configure DNS accordingly.

- No server uploads:
  - This site is client-only. All audio files you add to the repo will be published publicly. If you do not want to publish audio files, add them to `.gitignore` (already included) and do not commit them.

Troubleshooting

- Action failed? Check Actions -> the deploy run logs. Common issues:
  - Branch name mismatch (change `branches:`).
  - LFS files or very large files can cause problems in the deploy step.
  - If you want an orphan `gh-pages` branch (no commit history), enable `force_orphan: true` in the workflow `with:` section.

That's it — after a successful run and enabling Pages in repo settings your site should be available at the Pages URL. If you'd like I can:
- Adjust the workflow to only publish a `docs/` subfolder (recommended),
- Add a CNAME template and example DNS instructions,
- Or set up a PR preview workflow to publish to a temporary URL for pull requests.
Which of those would you like next?
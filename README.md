# Pocket Budget

A small calculator and monthly budget tracker. No install, no build step, no dependencies. Plain HTML, CSS and JavaScript.

## Features

- Basic calculator (+, -, ×, ÷, %, ±, backspace) with keyboard support
- Set a budget for each month
- Add expenses with a category and date, delete them any time
- Progress bar with a marker at your alert level
- Budget alerts:
  - A banner turns amber when you reach your alert level (default 80%)
  - It turns red when you pass 100%
  - Optional desktop notifications, sent once each time you cross a level
- "Use result as expense amount" sends the calculator result to the expense form
- Data is saved in your browser (localStorage). Nothing leaves your device

## Run it

Double-click `index.html`, or serve the folder (needed for desktop notifications in some browsers):

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Files

```
index.html   page structure
style.css    styling
app.js       calculator, budget and alert logic
.gitignore   files git should skip
```

## Push to GitHub

1. **Install git** from https://git-scm.com and set your identity once:

   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   ```

2. **Create an empty repository** on https://github.com/new. Name it `pocket-budget`.
   Do not tick "Add a README" (you already have one).

3. **Initialise and commit** from inside this folder:

   ```bash
   cd budget-calculator
   git init
   git add .
   git commit -m "Initial commit: calculator and budget tracker"
   git branch -M main
   ```

4. **Connect and push** (replace `YOUR-USERNAME`):

   ```bash
   git remote add origin https://github.com/YOUR-USERNAME/pocket-budget.git
   git push -u origin main
   ```

5. **Sign in when asked.** GitHub no longer accepts account passwords on the command line. Use either:
   - a Personal Access Token as the password (GitHub > Settings > Developer settings > Personal access tokens), or
   - the GitHub CLI: `gh auth login`, then push again.

### Pushing later changes

```bash
git add .
git commit -m "Describe what you changed"
git push
```

### Optional: host it free with GitHub Pages

In your repo go to **Settings > Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`, then Save. After a minute the app is live at `https://YOUR-USERNAME.github.io/pocket-budget/`.

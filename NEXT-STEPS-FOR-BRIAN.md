# Next steps for Brian

A short checklist for when you are home and ready to put this calendar on GitHub. Muse already prepared the project locally. Nothing has been created or pushed on GitHub.

## 1. Create an empty public repository

- Sign in to the **JavaPaws** GitHub account.
- Create a new repository.
- Suggested name: `local-events-calendar`.
- Make it **public**.
- Do **not** add a README, license, or `.gitignore`. This project already has those files, and starting from an empty repo keeps the first push clean.

## 2. Tell Muse how to push it

Reply to Muse with the exact repository name (if you used something other than `local-events-calendar`, say so).

Then pick one of these ways to give access:

- Connect GitHub to Grok Bot / Cursor, or
- Create a **fine-grained** personal access token scoped to **only this repository**, with **Contents: Read and write**. Add **Pages** and **Actions** access if GitHub offers those scopes.

Do **not** paste the token into the chat. Muse will send a secure form for it.

Please also send the real **Casa Kruse** logo image (the humorous orange-cat mark) so Muse can replace the placeholder at `assets/logo.png`.

## 3. What happens next

Once the repo name and access are in place, Muse will:

- Push this prepared project to the new repository.
- Remove the placeholder sample events.
- Seed real events from the agreed sources.
- Turn on GitHub Pages from the `main` branch root, so the site is at `https://javapaws.github.io/local-events-calendar/` (or `https://javapaws.github.io/<your-repo-name>/` if you chose a different name).
- Start the every-other-week sweep. New listings, including ones you or Noreen send by chat or email, go live automatically.

You do not need to run any build commands. After Pages is on, the public site is just this folder served as a static page.

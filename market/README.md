# Apply Desk

A separate app from the personal email sender in the parent folder. Nothing there is shared or modified.

Anyone can register, write their own profile, add the countries they want to apply in, and send applications from their own mailbox. Roles and countries are whatever the person types. There is no India or UAE list in the code.

## Run it

From this `market` folder, in two terminals:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn backend.main:app --host 127.0.0.1 --port 8001 --reload
```

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5174

The personal sender keeps ports 8000 and 5173. Start this app from the `market` folder so Python loads this `backend` package.

## What a person does

After registering, a person lands on **Get started**, a checklist of the steps below.

1. Register and fill in Profile: name, contact email, phone, LinkedIn, GitHub, portfolio, experience, projects and skills. A PDF or Word document can fill those fields. Review them, then save.
2. Add target countries (Germany, Remote, UAE, or any other name), with the location line and phone that should appear on applications there.
3. Open Resumes and upload PDF or Word files, up to 5 per country and up to 3 countries. Each file is scanned in the background for the role it targets and its skills (editable). Jobs get the resume that best matches their role, skills and description; the country's default is used when nothing matches.
4. Pick an email style (very formal, formal, casual, very casual, Gen Z) and an achievement method (CAR, STAR, PAR or XYZ) on Email style. These, plus an optional 300-character note, are added to every email and generated-resume prompt.
5. Connect a mailbox. The Mailbox page has step-by-step instructions for Gmail, Zoho and custom domains, and a button that sends a test email. Gmail needs an app password, not the normal account password. The password is encrypted and is never sent back to the browser.
6. Add jobs by hand or upload a `.xlsx` or `.csv`. Email is required. Role, company name, job description, skills, country, and referral name are optional. A blank role sends a cold email. The Jobs page has the column list, an Excel template, and a prompt to paste into ChatGPT to build the file. After the upload, change the resume on any row, or generate a resume instead.
7. Preview the email. Dry run is the default. A live send waits 10 seconds between messages and stops at 25 sent applications per day. The same company, role, and address is not emailed twice.

Uploaded spreadsheets and their job rows are deleted after `UPLOAD_RETENTION_DAYS` (30 by default). Send history (date, company, role and recipient) is kept.

Open AI model in the app to choose a local Ollama model or an API (ChatGPT, Claude, Gemini, Grok, or another OpenAI-compatible address). Load the model list and pick one. An API key is encrypted and is never sent back to the browser. A Cursor API key is for Cursor agents and cannot write these emails. `OLLAMA_BASE_URL` and `OLLAMA_MODEL` in `.env` are the local defaults before anything is saved.

## Admin

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. On startup that account is created, or promoted if it already exists, and its password is set to `ADMIN_PASSWORD`. The admin keeps a normal account and also gets an **Admin** page:

- a list of clients with setup status, resume count, mailbox status and send counts
- each client's details, resumes, uploads, send history and admin activity
- disable or enable an account
- **Sign in as client** for one hour. A banner shows whose account you are in. Live sends are blocked, and every change is logged on the client's page. **Return to admin** switches back.

## Not in this version

Payments, public hosting, Google login, and job search.

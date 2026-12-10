# Hiring panel — Razeen H — AI Full Stack Developer

Date: 2026-11-11
Source: `resumes/UAE-CV's/revised/AI-Full-Stack-Developer-CV-Razeen-UAE.docx`
Role: AI Full Stack Developer. No job posting was provided. Reviewers judged the title only.

All seven reviewers ran on Grok, separately, and were told to try to reject the CV. Reader verdicts use HIRE, MAYBE, or PASS. On that scale PASS means the reader passes on the candidate. The automated screen uses PASS or REJECT. On that scale PASS means a recruiter should see the file.

This is a structured second opinion made by language models. It does not guarantee an interview or a job, and it is not career or legal advice.

## Verdicts

1. Automated screen — PASS
2. Hiring manager — NO
3. Hiring manager (day one) — PASS
4. Rival applicant — PASS
5. CEO — PASS
6. Recruiter (top third only) — PASS
7. Teammate — PASS

The screen would show the file to a person. Every human reader passed on it, and the hiring manager who decides interviews said NO. No reviewer said HIRE or MAYBE. The CV is stronger than the 2026-11-09 draft on structure and results, and it is still not strong for this title. The screen was the only reviewer who let it through.

## 1. Automated screen — PASS

1. "Hosting dashboards serve 5,000+ active users, and white-label portals are used by 1,000+ users." is repeated by "Dashboards serve 5,000+ active users. White-label portals on the same stack are used by 1,000+ users."
2. "Billing | Stripe, Razorpay" has no employer or dates, so it can be read as its own job.
3. "CI/CD | GitHub Actions" has the same problem: a header with no employer or dates.
4. "I set up and ran this CI/CD pipeline myself." adds nothing beyond the pipeline result in the rest of that bullet.
5. "Best Performer Award during the Aspire Systems internship for technical contribution and reliability." names no technical contribution.

The screen still passed it: the text reads top to bottom, both jobs have an employer and dates, contact details are present, and the file shows both AI work and full-stack work.

## 2. Hiring manager — NO

FIRST TEN SECONDS: The headline says AI Full Stack Developer. The summary says Full Stack Developer at Hostzop since Aug 2023, then lists company products and user counts. It never says what he built. "3+ years" is this one job. An AI title on a hosting catalog stops the read.

INTERVIEW QUESTIONS (if it had been a yes):
1. What did you personally design in the support assistant, and how was "more than 90% of answers were right" counted?
2. What is gpt-6-astra, what did the other 20 Dockerfiles fail on, and what command ran after the customer accepted it?
3. Which of the Spring Boot storage API, the FastAPI retrieval service, and the PHP reseller platform did you own, and who reviewed that code?

THREE WEAKEST LINES:
1. "After prompt engineering, more than 90% of answers were right." No question count, no judge, no definition of right, no score from before the prompt changes.
2. "OpenAI GPT-6 Astra (gpt-6-astra) writes the Dockerfile from the detected stack and reads a failed build or deploy log. About 80 in 100 generated Dockerfiles built on the first try. On the other 20, the customer accepts the chatbot's proposed action and the system runs the command." An unexplained model slug, an 80-in-100 rate with no sample, and a chatbot action that runs on the server.
3. "I set up and ran this CI/CD pipeline myself. A push to the production branch, plus the .env and SQL update, takes about an hour." Production still needs a hand-applied .env and a SQL update. "Myself" means no review. The following sentence still treats FTP as a release path.

## 3. Day-one hiring manager — PASS

HURT MOST: "OpenAI GPT-6 Astra (gpt-6-astra) writes the Dockerfile from the detected stack and reads a failed build or deploy log." The model name cannot be checked, and the next sentence has the system run the chatbot's command. An 80-in-100 figure with no eval set is not evidence of safe AI engineering.

TWO MORE PROBLEMS:
- "After prompt engineering, more than 90% of answers were right." Right has no sample, judge, or baseline.
- The headline says AI Full Stack Developer, the job title is Full Stack Developer, and the page is mostly PHP hosting, GST invoicing, and a spreadsheet mailer.

## 4. Rival applicant — PASS

HURT MOST: "OpenAI GPT-6 Astra (gpt-6-astra) writes the Dockerfile from the detected stack and reads a failed build or deploy log." A rival names a model a reviewer can verify and shows the eval. This slug reads made up, so the lead AI project collapses on contact.

TWO MORE PROBLEMS:
- "After prompt engineering, more than 90% of answers were right" has no test set or baseline.
- "A push to the production branch, plus the .env and SQL update, takes about an hour" ships secrets and hand-edited SQL. A rival shows migrations and a secret store.

## 5. CEO — PASS

HURT MOST: "After prompt engineering, more than 90% of answers were right." That is the only result on the flagship AI product, and it is not a change: no baseline, no definition of right, no tickets cut, no cost or time saved.

TWO MORE PROBLEMS:
- "used by 600+ active customers" and "Dashboards serve 5,000+ active users" are audience size. Nothing says what changed.
- The hard deltas (40 minutes to 5, 9+ hours of retyping a week, filing errors to zero) are PHP reseller and GST work, not the AI systems this role hires for.

## 6. Recruiter (top third only) — PASS

Read through the Git-to-live Kubernetes path. Did not credit billing, CI/CD, the internship, projects, or education.

HURT MOST: "Full Stack Developer at Hostzop Cloud Technologies (Aug 2023 - Present), with 3+ years building SaaS products." The summary opens as a job line. One Aug 2023 date is carrying 3+ years and three "major products," with no verb that says what he built.

TWO MORE PROBLEMS:
- "a RAG support assistant used by 600+ active customers" is the only AI claim in the summary, and it is a user count.
- "Hosting dashboards serve 5,000+ active users" adds a second count with no role, timeframe, or definition of active.

## 7. Teammate — PASS

HURT MOST: "Built the payment flow alone, from the payment APIs through invite handling and recurring invoices." People show up only as customers. "Alone" is the collaboration record: no reviewer, pair, or shared owner.

TWO MORE PROBLEMS:
- "I set up and ran this CI/CD pipeline myself." A production push includes the .env and SQL. No second person signs the release. FTP is still in the failure list.
- "the customer accepts the chatbot's proposed action and the system runs the command." Deletes need only that customer's confirm. The teammate would own production actions no teammate saw.

## Mistakes, worst first

1. **"OpenAI GPT-6 Astra (gpt-6-astra) writes the Dockerfile from the detected stack and reads a failed build or deploy log."** Rejected because the model id cannot be checked, the 80-in-100 rate has no sample, and the next sentence lets a chatbot action run on the server. Flagged by the hiring manager, the day-one manager, the rival, and the teammate. The model id is a fact Razeen supplied. The rebuild keeps it. It cannot be fixed without a counting method or a different public model id.

2. **"After prompt engineering, more than 90% of answers were right."** Rejected because there is no sample, no judge, and no before-score. Flagged by the hiring manager, the day-one manager, the rival, and the CEO. The first-version 60% figure stays off the page because Razeen asked for that. The rebuild keeps the 90% line and does not invent a test method.

3. **"Full Stack Developer at Hostzop Cloud Technologies (Aug 2023 - Present), with 3+ years building SaaS products."** Rejected because the summary lists products and user counts and does not say what he built, and one start date is carrying "3+ years." Flagged by the hiring manager and the recruiter. Fixed in the rebuild: the summary names the three things he built, and "3+ years" includes the Apr 2023–Jul 2023 internship.

4. **"Built the payment flow alone..." and "I set up and ran this CI/CD pipeline myself."** Rejected because "alone" and "myself" are the only words about how he works with other people, and they say he does not. Flagged by the teammate and the hiring manager. Fixed by dropping those two words. No teammate was invented.

5. **"Billing | Stripe, Razorpay" and "CI/CD | GitHub Actions."** Rejected because a top-to-bottom read can take them as separate jobs with no employer and no dates. Flagged by the screen. Fixed by nesting both under the Hostzop role.

6. **"Hosting dashboards serve 5,000+ active users, and white-label portals are used by 1,000+ users."** Rejected because the same counts are repeated in the dashboard bullets, and in the summary they have no verb. Flagged by the screen and the recruiter. Fixed by keeping the counts on the dashboard bullets only.

7. **"A push to the production branch, plus the .env and SQL update, takes about an hour."** Rejected because the release still needs a hand-applied .env and SQL, and FTP is still in the failure list. Flagged by the hiring manager, the rival, and the teammate. The rebuild leads with the time drop. The .env and SQL step stays, because that is the real release. A secret store or migration tool was not added.

8. **"Best Performer Award during the Aspire Systems internship for technical contribution and reliability."** Rejected because it names no technical result. Flagged by the screen. Left as written. The specific contribution is not in the resume.

## Second screen

The rebuilt text was screened again. Verdict: PASS. The second screen gave no reject reasons. Titles, employers, and dates read in order. Contact details are present. The file shows both the support assistant and full-stack product work.

Before: PASS. After: PASS. The screen was already a pass. The rebuild cleared the screen's five nits. It does not change the hiring manager's NO, because the 90% line and the GPT-6 Astra line are still the facts on the page.

Made with /hiring-panel by Alex Chen (@nocodealex) · chen.media

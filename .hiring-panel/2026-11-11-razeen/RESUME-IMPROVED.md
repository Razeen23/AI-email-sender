# Razeen H — AI Full Stack Developer

Same facts as `resumes/UAE-CV's/revised/AI-Full-Stack-Developer-CV-Razeen-UAE.docx`. Wording and order changed. No new employers, titles, dates, numbers, or tools.

RAZEEN H
AI Full Stack Developer
razeen.official23@gmail.com  |  India: +91 9345035514  |  UAE: +971 50 769 7208
linkedin.com/in/razeen-developer  |  github.com/Razeen23  |  razeen-portfolio.vercel.app

PROFESSIONAL SUMMARY
Full Stack Developer at Hostzop Cloud Technologies (Aug 2023 - Present). Built the API and retrieval for a RAG support assistant used by 600+ active customers, a Git-to-live Kubernetes path, and the Spring Boot API for an S3-compatible object storage platform. 3+ years building SaaS products, including an Aspire Systems internship (Apr 2023 - Jul 2023).

SKILLS
AI: Retrieval-Augmented Generation (RAG), LangChain, FAISS, OpenAI API, Google Gemini API, Ollama, Dockerfile generation, deploy error diagnosis
Frontend: JavaScript, TypeScript, React.js, Next.js, HTML5, CSS3, Tailwind CSS, Vite, AJAX, D3.js
Backend: Java 21, Spring Boot, Flyway, JWT, Python, FastAPI, Node.js, Express.js, Fastify, PHP, RESTful APIs, Authentication and Authorization
Databases: MySQL, PostgreSQL, MongoDB, Firebase, SQLite
Delivery: Docker, Docker Compose, Kubernetes, Helm, Ceph RGW, CI/CD, GitHub Actions, Git, GitHub, Linux

WORK EXPERIENCE
Full Stack Developer, Hostzop Cloud Technologies Pvt. Ltd.    Aug 2023 - Present
  AI Support Assistant  |  Python, FastAPI, React, LangChain, FAISS, MySQL, OpenAI API, Google Gemini API
  - Built the API and retrieval for a support assistant used by 600+ active customers. LangChain and FAISS pull the matching internal docs, and OpenAI or Gemini answer only from that text. Replies are usually 3-5 seconds, at most 7 seconds. After prompt engineering, more than 90% of answers were right.
  - Safe setup steps run on their own. A delete or other critical server command asks the customer to confirm before it runs. The customer can open a WHMCS ticket to the support team when they want a person, or when they do not know what to ask.
  Git-to-live Kubernetes path  |  React, TypeScript, Fastify, PostgreSQL, Docker, Kubernetes, Helm, Harbor
  - A GitHub repo or ZIP goes through stack detect, image build, Harbor, Helm, TLS, and DNS. OpenAI GPT-6 Astra (gpt-6-astra) writes the Dockerfile from the detected stack and reads a failed build or deploy log. About 80 in 100 generated Dockerfiles built on the first try. For the other 20, the customer confirms the chatbot's proposed action and the system runs that command.
  - Trivy scans the image, Helm installs it in its own namespace, and the same API adds a domain, a database, and WordPress.
  Hostzop Object Storage  |  Java 21, Spring Boot, MySQL, Flyway, JWT, Next.js, React, TypeScript, Tailwind, Docker, Ceph RGW
  - S3-compatible object storage for organizations, with a customer panel, an operator panel, and a billing API. Built the Spring Boot API for organization accounts, buckets, upload and download, versioning, and IAM-style access policies. Objects are stored on local disk or Ceph RGW.
  - Designed stateless JWT auth for customers, organization admins, and platform admins, including TOTP MFA, hashed refresh tokens, and module-level admin permissions.
  - Prepaid storage plans use invoices, Razorpay, PayPal, and bank-transfer confirmation. Digio KYC is required before an organization can buy capacity or create buckets. Next.js dashboards cover buckets, members, billing, and platform operations, deployed with Docker Compose and MySQL.
  Reseller Cloud Management Platform  |  PHP, JavaScript, AJAX, MySQL, REST APIs
  - A customer buys VMs, manages them, and resells them. Credits, monthly plans, and usage sit on one account. Admin and reseller views show profit, usage, and clients, with separate logins. The purchase runs VM provisioning, which cut setup from 40 minutes to 5 minutes.
  E-Invoicing Automation  |  PHP, MasterGST API, MySQL
  - Sent the billing system's existing order to MasterGST to create the GST invoice, after checking GSTIN and invoice fields. Removed 9+ hours of retyping each week, and filing errors on this flow went to zero.
  Hosting dashboards and white-label portals  |  PHP, JavaScript, AJAX, MySQL, D3.js
  - Dashboards serve 5,000+ active users. White-label portals on the same stack are used by 1,000+ users.
  - A reseller attaches their own domain and branding and sells hosting under their name. D3.js shows billing, usage, and server metrics, loaded by AJAX without a full page reload.
  Billing  |  Stripe, Razorpay
  - Built the payment flow, from the payment APIs through invite handling and recurring invoices. A verified payment turns the service on immediately, so nobody turns the order on by hand.
  CI/CD  |  GitHub Actions
  - Set up this CI/CD pipeline. A push to the production branch, plus the .env and SQL update, takes about an hour, down from half a day to a day. Releases with a build, FTP, or backend problem dropped from about 6 in 10 to about 1 in 10.

Full Stack Developer Intern, Aspire Systems    Apr 2023 - Jul 2023
- Engineered a real-time face recognition attendance system using Python, OpenCV, cvzone, and NumPy. Serialized a facial-matching model with Pickle and sent recognized attendance records to Firebase.

PROJECTS
AI Email Sender  |  Python, Ollama, SMTP, SQLite, Pandas
- Built a sender that uses Ollama to write a separate email for each spreadsheet row from that company's job description, not one copied template. A typical send is about 50 emails, with 10 seconds between each.
- Each row gets the resume that matches the JD, including an India or UAE resume when the row asks for it. SQLite blocks a second send to the same address.
Spotcard, Digital Invitation Platform  |  React.js, Node.js, Vite
- Built a mobile-first invitation link for an event, instead of a paper card or a static image. APIs store the host profile, media, and event details. The guest page has a map, a schedule, a calendar add, and a media gallery.

EDUCATION
Bachelor of Computer Applications (BCA)  |  2019 - 2022
Mohamed Sathak College of Arts and Science, Chennai
Diploma in Counseling Psychology (Online), Sypa IIE  |  2020 - 2021

CERTIFICATIONS
Full Stack Development, Offline Training  |  Back-end Development, Meta  |  JavaScript, Udemy  |  Fundamentals of Cybersecurity, upGrad

AWARDS
Best Performer Award during the Aspire Systems internship for technical contribution and reliability.

LANGUAGES
English (Fluent), Tamil (Native), Hindi

## Questions

These are the fixes the panel asked for that are not on the resume. Nothing above invents an answer.

1. [ADD: how "more than 90% of answers were right" was counted.] Sample size, who judged an answer, and what "right" meant. The first-version 60% stays off the page unless you want it back.
2. [ADD: how "about 80 in 100" generated Dockerfiles was counted.] Over what period, and what the other 20 were. You already said those 20 are not confirmed build failures.
3. [ADD: the specific technical result behind the Best Performer award.] The current line only says technical contribution and reliability.
4. [ADD: a level for Hindi, if you want one.] English is Fluent and Tamil is Native. Hindi has no level.
5. Reviewers do not recognize "gpt-6-astra" as a model they can look up. Keep it if that is the exact id you want printed.

Made with /hiring-panel by Alex Chen (@nocodealex) · chen.media

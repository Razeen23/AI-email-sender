# Resume — rewritten

Same facts as `resumes/UAE-CV's/AI-Full-Stack-Developer-CV-Razeen-UAE.pdf`, plus the answers locked below. No open `[ADD]` gaps remain.

The +91 number is India. The UAE number stays on the same line.

The second automated screen rejected the earlier draft because the AI lines had no results. Those results are now filled in from your answers. The screen has not been run again on this version.

---

RAZEEN H
AI Full Stack Developer
razeen.official23@gmail.com | India: +91 9345035514 | UAE: +971 50 769 7208
linkedin.com/in/razeen-developer | github.com/Razeen23 | razeen-portfolio.vercel.app

Summary
Full Stack Developer with 3+ years building SaaS products. Current role is Full Stack Developer at Hostzop Cloud Technologies (Aug 2023–Present): hosting dashboards for 5,000+ active users, white-label portals for 1,000+ users, and two AI features on that platform, a RAG support assistant used by 600+ active customers and a Git-to-live Kubernetes path.

Skills
AI: Retrieval-Augmented Generation (RAG), LangChain, FAISS, OpenAI API, Google Gemini API, Ollama, Dockerfile generation, deploy error diagnosis
Frontend: JavaScript, AJAX, HTML5, CSS3, D3.js, React.js, TypeScript, Tailwind CSS, Vite
Backend: PHP, Node.js, Express.js, Fastify, FastAPI, Python, RESTful APIs, Authentication and Authorization
Databases: MySQL, PostgreSQL, MongoDB, Firebase, SQLite
Delivery: Docker, Kubernetes, Helm, GitHub Actions, Git, GitHub, Linux

Experience
Full Stack Developer, Hostzop Cloud Technologies Pvt. Ltd. — Aug 2023 – Present
• Built hosting dashboards and APIs in PHP, JavaScript, AJAX, MySQL, and D3.js. Dashboards serve 5,000+ active users. White-label portals on the same stack are used by 1,000+ users: a reseller attaches their own domain and branding and sells hosting under their name. D3.js shows billing, usage, and server metrics. AJAX loads those numbers without a full page reload.
• Built the Stripe and Razorpay billing flow alone, from the payment APIs through invite handling and recurring invoices. A verified payment turns the service on immediately, so nobody turns the order on by hand.
• Built the in-product support assistant (Python, FastAPI, LangChain, FAISS, MySQL, OpenAI API, Google Gemini API), used by 600+ active customers. One other person built the React screen. LangChain and FAISS pull the matching internal docs. OpenAI or Gemini answer only from that text. Replies are usually 3–5 seconds, and at most 7. About 60% of answers were right in the first version; after prompt engineering, more than 90%.
• Safe setup steps run on their own. A delete or other critical server command asks the customer to confirm. The customer can open a WHMCS ticket to the support team when they already have an answer and still want a person, or when they do not know what to ask.
• Built a Git-to-live Kubernetes path (React, TypeScript, Fastify, PostgreSQL, Docker, Kubernetes, Helm, Harbor). A GitHub repo or ZIP goes through stack detect, image build, Harbor, Helm, TLS, and DNS. Trivy scans the image, Helm installs it in its own namespace, and the same API adds a domain, a database, and WordPress.
• OpenAI GPT-6 Astra (gpt-6-astra) writes the Dockerfile from the detected stack and reads a failed build or deploy log. About 80 in 100 generated Dockerfiles built on the first try. On the other 20, the customer does not edit the file. They check the chatbot's proposed action and accept it, and the system runs the command. Those 20 are often a misconfiguration, not a failed build.
• Replaced manual production deploys with GitHub Actions, built and run by me. A release took half a day to a day, and the failures were a bad build, an FTP transfer, or the backend not coming up. About 6 in 10 of those releases hit one of those problems. A push to the production branch, plus the .env and SQL update, now takes about an hour, and about 1 in 10 releases still hit a problem.

Full Stack Developer Intern, Aspire Systems — Apr 2023 – Jul 2023
• Engineered a real-time face recognition attendance system using Python, OpenCV, cvzone, and NumPy.
• Serialized a facial-matching model with Pickle and sent recognized attendance records to Firebase.

Projects
Reseller Cloud Management Platform — PHP, JavaScript, AJAX, MySQL, REST APIs
• Built the flow where a customer buys VMs, manages them, and resells them. Credits, monthly plans, and usage sit on one account, so the reseller sees sales and cost together. Admin and reseller views show profit, usage, and clients, with separate logins.
• The purchase runs VM provisioning, which cut setup from 40 minutes to 5 minutes.

E-Invoicing Automation — PHP, MasterGST API, MySQL
• Sent the billing system's existing order to MasterGST to create the GST invoice, after checking GSTIN and invoice fields.
• Removed 9+ hours of retyping each week, and filing errors on this flow went to zero.

Spotcard, Digital Invitation Platform — React.js, Node.js, Vite
• Built a mobile-first invitation link for an event, instead of a paper card or a static image. APIs store the host profile, media, and event details. The guest page has a map, a schedule, a calendar add, and a media gallery.

AI Email Sender — Python, Ollama, SMTP, SQLite, Pandas
• Built a sender that uses Ollama to write a separate email for each spreadsheet row from that company's job description, not one copied template, and to attach the resume that matches the JD, including an India or UAE resume when the row asks for it. SQLite blocks a second send to the same address.
• A typical send is about 50 emails, with 10 seconds between each. The mail provider can ban the account or flag it as spam above about 250 in a short window, so the sender stays under that.

Education
Bachelor of Computer Applications (BCA), Mohamed Sathak College of Arts and Science, Chennai — 2019 – 2022
Diploma in Counseling Psychology (Online), Sypa IIE — 2020 – 2021

Certifications
• Full Stack Development, Offline Training
• Back-end Development, Meta
• JavaScript, Udemy
• Fundamentals of Cybersecurity, upGrad

Awards
• Best Performer Award during the Aspire Systems internship for technical contribution and reliability.

Languages
English (Fluent), Tamil (Native), Hindi

---

## Questions only you can answer

1. Locked. Manual release: half a day to a day. Failures: build, FTP, backend not coming up. About 6 in 10 before, about 1 in 10 after. After Actions: push to production, then update .env and the SQL file, about an hour. The CV does not say 5x or 90%.
2. Locked. 600+ active customers. Replies usually 3–5 seconds, at most 7. About 60% of answers were right on the first version, more than 90% after prompt engineering. WHMCS ticket if they want a person or do not know what to ask. Critical deletes and commands ask for confirmation.
3. Locked. Model is OpenAI GPT-6 Astra (gpt-6-astra) for the Dockerfile and the failed build or deploy log. About 80 in 100 generated Dockerfiles built on the first try. The other 20 are not a confirmed failed build. The customer checks the chatbot response and accepts the action, and the system runs the command. No hand edit of the Dockerfile.
4. Locked. No lifetime total. A typical send is about 50 emails, 10 seconds apart. Above about 250 in a short window the provider can ban the account or flag it as spam. Each email is written for that company and JD, and the matching resume is attached.
5. Locked. No specific number for Spotcard. The CV describes the product only.
6. Locked. Billing (Stripe and Razorpay) was solo: payment APIs, invite handling, and recurring invoices. The support assistant backend was mine; one other person built the React screen. GitHub Actions deploys were solo.
7. Locked. +91 is India. The UAE number stays beside it.

Reseller Cloud Management Platform, E-Invoicing, Spotcard, and AI Email Sender stay outside Hostzop. The PDF does not say those four were Hostzop work. The Hostzop-named projects (the assistant, the Kubernetes path, the white-label portals) are folded into the Hostzop job so they are not told twice.

Made with /hiring-panel by Alex Chen (@nocodealex) · chen.media

import { useState } from "react";

type Provider = "gmail" | "zoho" | "custom" | "outlook";

const tabs: Array<{ value: Provider; label: string }> = [
  { value: "gmail", label: "Gmail" },
  { value: "zoho", label: "Zoho Mail" },
  { value: "custom", label: "Own domain" },
  { value: "outlook", label: "Outlook / Hotmail" },
];

function Settings({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 rounded-lg bg-slate-50 px-3 py-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-slate-500">{label}</dt>
          <dd className="font-mono text-slate-800">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function SmtpGuide({ onUse }: { onUse: (host: string, port: number) => void }) {
  const [provider, setProvider] = useState<Provider>("gmail");

  return (
    <section className="card max-w-xl">
      <h2 className="font-semibold">How to connect your email</h2>
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button key={tab.value} type="button" className={provider === tab.value ? "btn-primary" : "btn-secondary"} onClick={() => setProvider(tab.value)}>
            {tab.label}
          </button>
        ))}
      </div>

      {provider === "gmail" && (
        <div className="flex flex-col gap-3 text-sm text-slate-700">
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            <li>
              Turn on 2-Step Verification: Google Account → Security → 2-Step Verification. App passwords only appear after this is on.
            </li>
            <li>
              Open{" "}
              <a className="font-medium text-indigo-600" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">
                myaccount.google.com/apppasswords
              </a>
              .
            </li>
            <li>Type a name such as “Apply Desk” and click Create.</li>
            <li>Copy the 16-character password Google shows. It is shown only once.</li>
            <li>Fill in the mailbox form with these settings, paste the app password, then click Test connection.</li>
          </ol>
          <Settings
            rows={[
              ["Host", "smtp.gmail.com"],
              ["Port", "587"],
              ["Username", "your full Gmail address"],
              ["From email", "the same Gmail address"],
              ["Password", "the 16-character app password"],
            ]}
          />
          <button type="button" className="btn-secondary w-fit" onClick={() => onUse("smtp.gmail.com", 587)}>
            Use Gmail settings
          </button>
          <div className="flex flex-col gap-1 rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
            <p className="font-medium">If it does not work</p>
            <p>“App passwords” is missing: 2-Step Verification is off, or a work or school admin has blocked it.</p>
            <p>“Username and password not accepted”: you used your normal Gmail password instead of the app password.</p>
            <p>You changed your Google password: Google revokes app passwords. Create a new one and save it here again.</p>
          </div>
        </div>
      )}

      {provider === "zoho" && (
        <div className="flex flex-col gap-3 text-sm text-slate-700">
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            <li>In Zoho Mail, open Settings → Mail Accounts and make sure SMTP access is allowed.</li>
            <li>If you use two-factor sign-in, create an app-specific password in Zoho Accounts → Security → App Passwords.</li>
            <li>Use these settings. Accounts created in India usually use smtp.zoho.in.</li>
          </ol>
          <Settings
            rows={[
              ["Host", "smtp.zoho.com or smtp.zoho.in"],
              ["Port", "465"],
              ["Username", "your full Zoho address"],
              ["Password", "your Zoho password or app password"],
            ]}
          />
          <button type="button" className="btn-secondary w-fit" onClick={() => onUse("smtp.zoho.com", 465)}>
            Use Zoho settings
          </button>
        </div>
      )}

      {provider === "custom" && (
        <div className="flex flex-col gap-3 text-sm text-slate-700">
          <p>For an address on your own domain (Hostinger, GoDaddy, Namecheap and similar):</p>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            <li>Open your hosting panel and find the email account's “SMTP settings” or “Configure mail client”.</li>
            <li>Copy the outgoing (SMTP) server and port. It is usually smtp.yourprovider.com on port 465.</li>
            <li>The username is the full email address and the password is that mailbox's password.</li>
          </ol>
        </div>
      )}

      {provider === "outlook" && (
        <div className="flex flex-col gap-2 text-sm text-slate-700">
          <p>
            Microsoft is turning off password sign-in over SMTP for Outlook.com and Hotmail accounts, so they often fail here.
            Use a Gmail address for now. Sign in with Microsoft is planned.
          </p>
        </div>
      )}

      <p className="text-xs text-slate-500">
        Your password is encrypted and never shown again. You can revoke an app password at any time from your email provider.
      </p>
    </section>
  );
}

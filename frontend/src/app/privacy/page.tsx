import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

const summary = [
  "We store only what a Kanban workspace needs to work: your name, your e-mail and your boards.",
  "No advertising, no trackers, no profiling and no selling data. Ever.",
  "Passwords are stored as bcrypt hashes — not even we can read them.",
  "Deleting your account removes your boards, tasks and memberships for good.",
];

const sections = [
  {
    title: "What we store",
    body: [
      "Account data: the name, e-mail address and password you sign up with, plus an optional avatar. The password is kept only as a bcrypt hash with a per-user salt, so the original value is never stored or recoverable.",
      "Workspace data: the boards you create or join, their columns and tasks, memberships, invitations and the activity feed that records who changed what. This is the content you typed into the product — nothing more.",
      "We do not ask for a phone number, address, documents or payment details, and there is no third-party analytics, advertising or tracking script anywhere in the app.",
    ],
  },
  {
    title: "Why we store it",
    body: [
      "Your e-mail identifies your account when you sign in. Your name and avatar are shown to people who share a board with you. Boards, tasks and memberships are the product itself: without them there is nothing to display.",
      "Activity entries exist so a team can see what changed on a board and who changed it. Invitations exist so board owners and admins can add collaborators who accept or decline.",
    ],
  },
  {
    title: "What we never do",
    body: [
      "We do not sell, rent or trade your data. We do not share it with advertisers, data brokers or analytics providers.",
      "We do not use tracking cookies, fingerprinting or cross-site pixels. Session tokens are held in httpOnly cookies and are not readable by page scripts.",
      "We do not train AI models on your content, and no one reads your boards by hand. Access to the database is limited to operating the service.",
    ],
  },
  {
    title: "AI features",
    body: [
      "The optional AI helpers (generate a backlog, break a task down, summarize a board) work on the text you explicitly send them: the goal you type, the task being split, or the board's titles and descriptions.",
      "When the workspace is configured with a Google Gemini API key, that text is sent to Google's Gemini API to produce the suggestion. Without a key, the same endpoints answer locally with deterministic rules and no content leaves the server.",
      "AI output is a suggestion you choose to accept. It is never used to profile you or to build advertising audiences.",
    ],
  },
  {
    title: "How we protect it",
    body: [
      "Passwords are hashed with bcrypt, never stored in plain text. The access token expires after 15 minutes; the refresh token expires after seven days and is rotated when renewed.",
      "Every request is authenticated and scoped: you can only read or change boards you are a member of. Deleting an account requires your current password, so a stolen session alone cannot destroy your data.",
      "Sign-in, registration and account deletion are rate limited to slow down password guessing, and the API sends the standard hardening headers (content security policy, no-sniff, frame protection). In a production deployment the API is served over HTTPS.",
    ],
  },
  {
    title: "Your session",
    body: [
      "After you sign in, the access and refresh tokens are stored in httpOnly cookies. Your browser sends them with requests to the API, but page scripts cannot read them. The refresh token is rotated on renewal and expires after seven days; logging out clears the cookies.",
    ],
  },
  {
    title: "Retention and deletion",
    body: [
      "Data stays while your account exists. From the profile menu you can delete your account at any time by confirming your current password.",
      "That single action permanently removes your account, the boards you own and all of their tasks, plus your memberships and invitations. Tasks assigned to you on other people's boards stay with those boards but are no longer assigned to you. Deletion cannot be undone, and we keep no shadow copy afterwards.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "You can review and change your account details while signed in, stop using the service at any time, and delete everything yourself without asking permission.",
      "If you want to know what is stored about you, or have any question about this policy, contact the project owner — the same person who operates this deployment.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <Link
        href="/"
        className="inline-flex h-10 items-center gap-2 rounded-full bg-emerald-700 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-600 focus-ring"
      >
        <ArrowLeft size={16} /> Back to home
      </Link>

      <header className="mt-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-900/40 px-3.5 py-1.5 text-xs font-semibold text-matcha">
          <ShieldCheck size={14} /> Privacy
        </span>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Your data, kept simple
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
          kanbanFlow stores the basics a Kanban workspace needs to function and
          nothing else. No advertising, no trackers, no hidden profiling — this
          page explains exactly what is kept, why, and how to remove it.
        </p>
        <p className="mt-3 text-xs text-zinc-500">
          Last updated: December 2, 2026
        </p>
      </header>

      <section className="mt-8 rounded-2xl border border-emerald-500/20 bg-emerald-950/30 p-6">
        <h2 className="text-sm font-semibold tracking-wide text-matcha">
          The short version
        </h2>
        <ul className="mt-4 space-y-3 text-sm leading-6 text-zinc-300">
          {summary.map((item) => (
            <li key={item} className="flex gap-3">
              <span
                aria-hidden
                className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-400"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-semibold tracking-tight text-white">
              {section.title}
            </h2>
            <div className="mt-3 space-y-3 text-sm leading-6 text-zinc-300">
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <footer className="mt-12 border-t border-white/10 pt-6">
        <Link
          href="/"
          className="inline-flex h-10 items-center gap-2 rounded-full bg-emerald-700 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-600 focus-ring"
        >
          <ArrowLeft size={16} /> Back to home
        </Link>
      </footer>
    </main>
  );
}

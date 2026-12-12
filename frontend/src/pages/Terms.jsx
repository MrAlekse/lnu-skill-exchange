import { ShieldCheck } from 'lucide-react'

/* Terms and Conditions shown on the sign-up form, login footer, and in-app Terms page. */
export const TERMS = [
  ['Who can join', 'LNU Skill Exchange is intended for students of Leyte Normal University. Provide your accurate name and a valid email address you can access.'],
  ['Keep your account safe', 'Do not share your password with anyone. You are responsible for all activity under your account. Notify the System Creator immediately if you suspect unauthorized access.'],
  ['Be kind and respectful', 'Treat every classmate with courtesy and respect. Bullying, harassment, hate speech, threats, or inappropriate messages are strictly prohibited and may result in account suspension or removal.'],
  ['Share honestly', 'Only list skills you genuinely possess at your honest proficiency level. Do not submit copied work, offer to complete graded assignments for others, or assist with academic dishonesty.'],
  ['Meet safely', 'Skill exchanges are arranged directly between students. Meet in safe, public, or on-campus locations, let a friend know your schedule, and never share financial, banking, or sensitive personal ID details through the platform.'],
  ['Free of charge', 'All skill swaps on LNU Skill Exchange are completely free. Do not use the platform to sell goods, offer paid tutoring/services, or post commercial advertisements.'],
  ['Your information and privacy', 'Other logged-in students can view your name, username, course, year level, bio, profile photo, and listed skills. Your email address and password are hidden from other students. Passwords are stored using salted PBKDF2 cryptographic hashing.'],
  ['Photos you upload', 'Upload only a PNG or JPEG photo under 2 MB that you own or have permission to use. Offensive, misleading, or inappropriate images will be removed.'],
  [
    'Exclusive Creator-Only Administration & User Data Editing',
    'LNU Skill Exchange maintains strictly ONE (1) Administrator account, which is exclusively owned and accessible ONLY by the System Creator. No other student, user, or third party is granted administrative access or privileges. Through this sole Creator Admin account, the System Creator reserves the full right and technical capability to view, edit, update, correct, reset, or remove any user data—including profile details (name, username, email, course, year level, bio), listed skills, uploaded photos, exchange requests, or user accounts—for system maintenance, data accuracy, user support, security, or enforcement of these Terms and Conditions.',
  ],
  ['Updates and account removal', 'The System Creator may modify or remove content or accounts that violate these Terms and Conditions. These terms may be updated as the platform evolves, and continued use constitutes acceptance of the latest version shown here.'],
]

export default function TermsText() {
  return (
    <div className="space-y-4 text-sm leading-6 text-ink/80">
      <p>
        Please read these Terms and Conditions carefully before creating an account or using{' '}
        <strong className="text-ink">LNU Skill Exchange</strong>. By registering or continuing to use this platform, you acknowledge and agree to all rules below.
      </p>

      {/* Highlighted Creator-Only Admin Disclosure */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-amber-500/20 dark:text-amber-400">
            <ShieldCheck className="h-4 w-4" aria-hidden />
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-ink">Notice on Single Creator-Only Admin Account</p>
            <p className="text-xs leading-5 text-ink/75">
              This platform has <strong className="text-ink">exactly one (1) Administrator account</strong>, accessible{' '}
              <strong className="text-ink">exclusively by the System Creator</strong>. The Creator may edit or manage user profile data, skills, photos, and accounts when required for support, accuracy, or rule enforcement. By signing up, you consent to this administrative access.
            </p>
          </div>
        </div>
      </div>

      <ol className="space-y-3">
        {TERMS.map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-link dark:bg-white/10 dark:text-amber-400">
              {i + 1}
            </span>
            <span>
              <strong className="text-ink">{title}.</strong> {text}
            </span>
          </li>
        ))}
      </ol>
      <p className="border-t border-line pt-3 text-xs text-ink/55">
        Last updated December 2026 &middot; Leyte Normal University Student Skill Exchange System.
      </p>
    </div>
  )
}

import { APP_LINKS } from "@/lib/appLinks";

/**
 * SignUpLink: a plain link to the web app's sign-up page, for the site's
 * "Get Started" / "Sign Up" buttons. Works in server components. Pass the same
 * className the button had so styling is unchanged.
 */
export default function SignUpLink({
  className,
  children,
  ariaLabel,
}: {
  className?: string;
  children: React.ReactNode;
  ariaLabel?: string;
}) {
  return (
    <a href={APP_LINKS.signUp} className={className} aria-label={ariaLabel}>
      {children}
    </a>
  );
}

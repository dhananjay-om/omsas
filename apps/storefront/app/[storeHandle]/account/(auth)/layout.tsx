// Auth route group layout — no redirect, no sidebar.
// The parent account/layout.tsx detects auth paths and passes children through directly;
// this file satisfies Next.js route-group layout requirements.

export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

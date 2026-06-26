import Link from 'next/link';

import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <main className="container mx-auto flex min-h-screen flex-col items-center justify-center gap-6 py-16 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">OMS SaaS</h1>
      <p className="max-w-xl text-muted-foreground">
        Multi-tenant ecommerce platform. Sign in to your merchant dashboard or create a new account.
      </p>
      <div className="flex gap-3">
        <Link href="/login"><Button>Sign in</Button></Link>
        <Link href="/signup"><Button variant="outline">Create account</Button></Link>
      </div>
    </main>
  );
}

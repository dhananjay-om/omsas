'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

// Redirect /account → /account/orders
export default function AccountIndexPage() {
  const params = useParams<{ storeHandle: string }>();
  const router = useRouter();

  useEffect(() => {
    router.replace(`/${params.storeHandle}/account/orders`);
  }, [params.storeHandle, router]);

  return null;
}

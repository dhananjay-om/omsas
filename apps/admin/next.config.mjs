/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: { typedRoutes: false },
  transpilePackages: ['@omsaas/sdk', '@omsaas/shared-types'],
};

export default nextConfig;

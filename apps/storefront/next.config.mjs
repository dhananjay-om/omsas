/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@omsaas/shared-types'],
  images: {
    remotePatterns: [{ protocol: 'http', hostname: 'localhost' }],
  },
};
export default nextConfig;

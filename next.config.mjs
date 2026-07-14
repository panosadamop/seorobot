/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // cheerio / undici pull in some server-only deps; keep them external
    serverComponentsExternalPackages: ["cheerio"],
  },
};

export default nextConfig;

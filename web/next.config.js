/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    appDir: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.API_URL || 'https://api-dev.nut-kit.com'}/api/:path*`,
      },
    ];
  },
  images: {
    domains: ['resume-builder-storage.s3.amazonaws.com'],
  },
};

module.exports = nextConfig;
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactCompiler: true,
  compress: true,
  experimental: {
    authInterrupts: true,
  },
};

export default nextConfig;

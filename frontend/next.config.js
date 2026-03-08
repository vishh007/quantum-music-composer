/** @type {import('next').NextConfig} */
const nextConfig = {
  // Tone.js and D3 use browser APIs — mark them as external for SSR
  experimental: {
    serverComponentsExternalPackages: [],
  },

  // Webpack: handle Tone.js's dynamic imports cleanly
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Tone.js is a client-only library
      config.externals = config.externals || [];
      config.externals.push("tone");
    }
    return config;
  },

  // Allow cross-origin API calls in dev
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;

// Next.js config file
import { NextConfig } from "next";
import withBundleAnalyzer from "@next/bundle-analyzer";

const withAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  experimental: {
    proxyClientMaxBodySize: "500mb",
  },
  productionBrowserSourceMaps: false,
  webpack: (config, { isServer }) => {
    // Handle canvas module - required for pdfjs-dist
    config.externals = [...(config.externals || []), { canvas: "canvas" }];

    if (!isServer) {
      // Use null-loader for canvas in client-side builds
      config.module.rules.push({
        test: /canvas/,
        use: "null-loader",
      });

      // Set fallback for canvas to false
      config.resolve.fallback = {
        ...config.resolve.fallback,
        canvas: false,
        encoding: false,
      };
    }

    return config;
  },
  turbopack: {},
};

export default withAnalyzer(nextConfig);



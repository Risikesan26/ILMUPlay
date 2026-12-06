import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Node WebSocket TTS dependencies external in serverless builds
  serverExternalPackages: ["msedge-tts", "ws"],
};

export default nextConfig;

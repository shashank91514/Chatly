// Vite configuration for React JSX compilation and Tailwind CSS v4 integration
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Enable React fast refresh and Tailwind CSS utility processing
  plugins: [react(), tailwindcss()],
  server: {
    // Local development server port (matches backend CLIENT_URL in .env)
    port: 5173
  }
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Node.js backend (Attendance / Employee / Scan API) → port 3001
      '/api/employees': { target: 'http://localhost:3001', changeOrigin: true },
      '/api/add-employee': { target: 'http://localhost:3001', changeOrigin: true },
      '/api/mark-attendance': { target: 'http://localhost:3001', changeOrigin: true },
      '/api/attendance': { target: 'http://localhost:3001', changeOrigin: true },

      // Python backend (Books / Users / Auth / Library) → port 5000
      '/api': { target: 'http://localhost:5000', changeOrigin: true },

      // Face-api.js models served from frontend/public/models
    },
  },
});

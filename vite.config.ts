import { duelRooms } from './server/duelRooms';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({plugins:[duelRooms(),react(),tailwindcss()],test:{include:['src/**/*.test.{ts,tsx}']}});

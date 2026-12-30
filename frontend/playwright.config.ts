/// <reference types="node" />

import { defineConfig } from 'playwright/test'
import { env } from 'node:process'

// ============================================================
// ENVIRONMENT CONFIGURATION
// ============================================================

// Détection de l'environnement GitHub Actions
const isCI = env.CI === 'true'

// ============================================================
// PLAYWRIGHT CONFIGURATION
// ============================================================

export default defineConfig({

  // ==========================================================
  // 1. TEST CONFIGURATION
  // ==========================================================

  // Dossier contenant les tests E2E
  testDir: './e2e',

  // Détection des fichiers de tests
  testMatch: '**/*.spec.ts',

  // Timeout global par test : 3 minutes
  timeout: 180000,

  // Timeout des assertions : 15 secondes
  expect: {
    timeout: 15000,
  },

  // ==========================================================
  // 2. EXECUTION STRATEGY
  // ==========================================================

  // Désactiver l'exécution parallèle
  fullyParallel: false,

  // Un seul worker pour limiter les appels Gemini
  workers: 1,

  // Désactiver les nouvelles tentatives automatiques
  retries: 0,

  // Interdire test.only() dans le pipeline CI
  forbidOnly: isCI,

  // ==========================================================
  // 3. TEST REPORTING
  // ==========================================================

  reporter: [

    // Résultats dans le terminal
    ['list'],

    // Rapport HTML Playwright
    [
      'html',
      {
        outputFolder: 'playwright-report',
        open: 'never',
      },
    ],

  ],

  // Dossier des artefacts de tests
  outputDir: 'test-results',

  // ==========================================================
  // 4. BROWSER CONFIGURATION
  // ==========================================================

  use: {

    // URL du frontend SmartQA
    baseURL: 'http://localhost:5173',

    // Navigateur Chromium
    browserName: 'chromium',

    // Local : navigateur visible
    // GitHub Actions : navigateur invisible
    headless: isCI,

    // Résolution du navigateur
    viewport: isCI
      ? {
          width: 1920,
          height: 1080,
        }
      : null,

    // ========================================================
    // 5. BROWSER LAUNCH OPTIONS
    // ========================================================

    launchOptions: {

      // Local : ralentissement de 2 secondes
      // CI : exécution sans ralentissement
      slowMo: isCI ? 0 : 2000,

      // Maximiser la fenêtre uniquement en local
      args: isCI
        ? []
        : ['--start-maximized'],

    },

    // ========================================================
    // 6. SCREENSHOTS
    // ========================================================

    // Captures automatiques en cas d'échec
    screenshot: 'only-on-failure',

    // ========================================================
    // 7. VIDEO RECORDING
    // ========================================================

    video: {

      // Local : enregistrer toutes les vidéos
      // CI : conserver uniquement les vidéos des échecs
      mode: isCI
        ? 'retain-on-failure'
        : 'on',

      // Résolution Full HD
      size: {
        width: 1920,
        height: 1080,
      },

    },

    // ========================================================
    // 8. TRACE VIEWER
    // ========================================================

    // Conserver les traces en cas d'échec
    trace: 'retain-on-failure',

  },

})
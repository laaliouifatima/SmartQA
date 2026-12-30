import { defineConfig } from 'playwright/test'

export default defineConfig({

  // Dossier des tests
  testDir: './e2e',

  // Détection des fichiers de tests
  testMatch: '**/*.spec.ts',

  // Timeout global par test
  timeout: 180000,

  // Timeout des assertions
  expect: {
    timeout: 15000,
  },

  // Exécution séquentielle
  fullyParallel: false,

  workers: 1,

  retries: 0,

  // Rapports
  reporter: [

    ['list'],

    ['html', {
      open: 'never',
    }],

  ],

  use: {

    baseURL: 'http://localhost:5173',

    // Affichage du navigateur
    headless: false,

    browserName: 'chromium',

    // Taille réelle de la fenêtre
    viewport: null,

    launchOptions: {

      // Ralentissement de deux secondes
      slowMo: 2000,

      args: [
        '--start-maximized',
      ],

    },

    // Captures en cas d'échec
    screenshot: 'only-on-failure',

    // Enregistrement vidéo
    video: {

      mode: 'on',

      size: {
        width: 1920,
        height: 1080,
      },

    },

    // Traces en cas d'échec
    trace: 'retain-on-failure',

  },

})
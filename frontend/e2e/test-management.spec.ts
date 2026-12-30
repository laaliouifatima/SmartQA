import {
  test,
  expect,
  type Page,
} from 'playwright/test'

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'


// ============================================================
// 1. CONFIGURATION PLAYWRIGHT
// ============================================================

test.use({

  baseURL: 'http://localhost:5173',

  serviceWorkers: 'block',

})


// ============================================================
// 2. CONFIGURATION DU ZOOM
// ============================================================

const PAGE_ZOOM = '70%'


// ============================================================
// 3. INTERFACE DES CAS DE TEST
// ============================================================

interface TestCase {

  id: string

  category: string

  question: string

  expected_answer: string

  expected_source: string

}


// ============================================================
// 4. CHARGEMENT DYNAMIQUE DU DATASET
// ============================================================

const DATASET_PATH = resolve(
  '../backend/ai_evaluation/dataset.json'
)

const testCases: TestCase[] = JSON.parse(

  readFileSync(
    DATASET_PATH,
    'utf8'
  ).replace(/^\uFEFF/, '')

)

const TOTAL_TESTS = testCases.length


// Récupération des catégories

const categories = [

  ...new Set(

    testCases.map(
      (testCase) => testCase.category
    )

  ),

].sort()


// Récupération des scénarios Cards

const cardsTests = testCases.filter(

  (testCase) => testCase.category === 'Cards'

)


// Identifiants utilisés pour la sélection multiple

const selectedIds = [

  'TC-001',

  'TC-007',

  'TC-015',

]

const SELECTED_COUNT = selectedIds.length


// ============================================================
// 5. VALIDATION DU DATASET
// ============================================================

if (TOTAL_TESTS === 0) {

  throw new Error(
    'Dataset is empty'
  )

}

const uniqueIds = new Set(

  testCases.map(
    (testCase) => testCase.id
  )

)

if (uniqueIds.size !== TOTAL_TESTS) {

  throw new Error(
    'Duplicate test IDs detected'
  )

}


// ============================================================
// 6. CENTRALISATION DES LOCATORS
// ============================================================

const testManagementPage = (page: Page) =>

  page.getByTestId(
    'test-management-page'
  )


const testRows = (page: Page) =>

  page.locator(
    '[data-testid^="test-row-"]'
  )


const searchInput = (page: Page) =>

  page.getByTestId(
    'search-test-cases'
  )


const categoryFilter = (page: Page) =>

  page.getByTestId(
    'category-filter'
  )


const resetFiltersButton = (page: Page) =>

  page.getByTestId(
    'reset-filters'
  )


const selectAllButton = (page: Page) =>

  page.getByTestId(
    'select-all-tests'
  )


const clearSelectionButton = (page: Page) =>

  page.getByTestId(
    'clear-selection'
  )


const selectedCount = (page: Page) =>

  page.getByTestId(
    'selected-count'
  )


const runSelectedButton = (page: Page) =>

  page.getByTestId(
    'run-selected-tests'
  )


const testCheckbox = (
  page: Page,
  testId: string
) =>

  page.getByTestId(
    `checkbox-${testId}`
  )


const testRow = (
  page: Page,
  testId: string
) =>

  page.getByTestId(
    `test-row-${testId}`
  )


// ============================================================
// 7. STOCKAGE DES REQUETES HTTP
// ============================================================

interface CapturedRequest {

  body: unknown

  header: string

}

const capturedRequests =
  new WeakMap<Page, CapturedRequest[]>()


// ============================================================
// 8. VERIFICATION DES SCENARIOS AFFICHES
// ============================================================

async function verifyDisplayedTests(

  page: Page,

  expectedTests: TestCase[]

) {

  const rows = testRows(page)


  // Vérification du nombre de lignes

  await expect(rows).toHaveCount(
    expectedTests.length
  )


  // Récupération des identifiants affichés

  const actualIds = await rows.evaluateAll(

    (elements) =>

      elements.map(

        (element) =>

          element.getAttribute('data-testid')

      ).sort()

  )


  // Identifiants attendus

  const expectedIds = expectedTests.map(

    (testCase) => `test-row-${testCase.id}`

  ).sort()


  expect(actualIds).toEqual(expectedIds)

}


// ============================================================
// 9. FONCTION DE RECHERCHE DYNAMIQUE
// ============================================================

async function verifySearch(

  page: Page,

  keyword: string

) {

  const normalizedKeyword =
    keyword.trim().toLowerCase()


  const expectedResults = testCases.filter(

    (testCase) =>

      [

        testCase.id,

        testCase.category,

        testCase.question,

        testCase.expected_answer,

        testCase.expected_source,

      ].some(

        (value) =>

          value
            .toLowerCase()
            .includes(normalizedKeyword)

      )

  )


  expect(

    expectedResults.length,

    `No reference data for ${keyword}`

  ).toBeGreaterThan(0)


  await searchInput(page).fill(keyword)


  await verifyDisplayedTests(

    page,

    expectedResults

  )

}


// ============================================================
// 10. SELECTION MULTIPLE
// ============================================================

async function selectThreeTests(
  page: Page
) {

  for (const testId of selectedIds) {

    await testCheckbox(
      page,
      testId
    ).check()


    await expect(

      testCheckbox(page, testId)

    ).toBeChecked()

  }


  await expect(

    selectedCount(page)

  ).toHaveText(
    String(SELECTED_COUNT)
  )


  await expect(

    runSelectedButton(page)

  ).toBeEnabled()

}


// ============================================================
// 11. LANCEMENT D'UNE CAMPAGNE
// ============================================================

async function launchCampaign(
  page: Page
) {

  await selectThreeTests(page)


  await runSelectedButton(page).click()


  // Vérification du statut

  await expect(

    page.getByText(
      'Test Campaign Running',
      { exact: true }
    )

  ).toBeVisible()


  // Vérification du verrouillage

  await expect(

    runSelectedButton(page)

  ).toBeDisabled()


  // Vérification du payload et du header HTTP

  expect(

    capturedRequests.get(page)

  ).toEqual([

    {

      body: {
        test_ids: selectedIds,
      },

      header: 'run',

    },

  ])

}


// ============================================================
// 12. SUITE DE TESTS SMARTQA AI
// ============================================================

test.describe(

  'SmartQA AI - Test Management',

  () => {


    // ========================================================
    // 13. PRECONDITIONS AVANT CHAQUE TEST
    // ========================================================

    test.beforeEach(async ({ page }) => {


      // ======================================================
      // ZOOM AUTOMATIQUE A 70 %
      // ======================================================

      await page.addInitScript(

        (zoom) => {

          document.addEventListener(

            'DOMContentLoaded',

            () => {

              document.documentElement
                .style.setProperty(
                  'zoom',
                  zoom
                )

            },

            { once: true }

          )

        },

        PAGE_ZOOM

      )


      // ======================================================
      // INITIALISATION DES REQUETES
      // ======================================================

      const requests: CapturedRequest[] = []

      capturedRequests.set(
        page,
        requests
      )

      let statusChecks = 0


      // ======================================================
      // API MOCKING - FASTAPI
      // ======================================================

      await page.route(

        '**/tests/**',

        async (route) => {

          const request = route.request()

          const path = new URL(
            request.url()
          ).pathname


          // --------------------------------------------------
          // GET /tests/cases
          // --------------------------------------------------

          if (path === '/tests/cases') {

            return route.fulfill({

              status: 200,

              json: {

                total_tests: TOTAL_TESTS,

                total_categories:
                  categories.length,

                categories,

                test_cases: testCases,

              },

            })

          }


          // --------------------------------------------------
          // POST /tests/run-selected
          // --------------------------------------------------

          if (

            path === '/tests/run-selected' &&

            request.method() === 'POST'

          ) {

            requests.push({

              body: request.postDataJSON(),

              header:
                request.headers()['x-smartqa'],

            })


            return route.fulfill({

              status: 202,

              json: {

                status: 'RUNNING',

                message:
                  'Selected test campaign started',

                total_tests: SELECTED_COUNT,

                test_ids: selectedIds,

              },

            })

          }


          // --------------------------------------------------
          // GET /tests/status
          // --------------------------------------------------

          if (path === '/tests/status') {

            let executionStatus = 'IDLE'

            if (requests.length > 0) {

              statusChecks += 1

              executionStatus =

                statusChecks === 1

                  ? 'RUNNING'

                  : 'COMPLETED'

            }


            const completed =
              executionStatus === 'COMPLETED'


            return route.fulfill({

              status: 200,

              json: {

                status: executionStatus,

                execution_mode:
                  requests.length > 0
                    ? 'SELECTED'
                    : null,

                started_at: null,

                finished_at: null,

                duration:
                  completed ? 6 : null,

                total_tests:
                  requests.length > 0
                    ? SELECTED_COUNT
                    : 0,

                passed:
                  completed
                    ? SELECTED_COUNT
                    : 0,

                failed: 0,

                errors: 0,

                skipped: 0,

                pass_rate:
                  completed ? 100 : null,

                message:
                  'Test campaign status',

                error: null,

              },

            })

          }


          return route.abort()

        }

      )


      // ======================================================
      // SIMULATION DU RAPPORT DASHBOARD
      // ======================================================

      await page.route(

        '**/dashboard/results',

        async (route) => {

          return route.fulfill({

            status: 200,

            json: {

              summary: {

                execution_date:
                  new Date().toISOString(),

                total_tests: SELECTED_COUNT,

                passed: SELECTED_COUNT,

                failed: 0,

                errors: 0,

                skipped: 0,

                pass_rate: 100,

                average_response_time: 1,

                average_similarity_score: 0.75,

                retrieval_accuracy: 100,

                expected_value_match: 100,

              },


              results: testCases

                .filter(

                  (testCase) =>

                    selectedIds.includes(
                      testCase.id
                    )

                )

                .map((testCase) => ({

                  ...testCase,

                  status: 'PASSED',

                  actual_answer:
                    testCase.expected_answer,

                  actual_source:
                    testCase.expected_source,

                  response_time: 1,

                  similarity_score: 0.75,

                  error_type: null,

                  error_message: null,

                })),

            },

          })

        }

      )


      // ======================================================
      // NAVIGATION VERS TEST MANAGEMENT
      // ======================================================

      await page.goto(
        '/test-management'
      )


      // Vérification de l'affichage

      await expect(

        testManagementPage(page)

      ).toBeVisible()


      // Vérification dynamique du dataset

      await expect(

        testRows(page)

      ).toHaveCount(TOTAL_TESTS)


      // Vérification du zoom à 70 %

      const currentZoom = await page.evaluate(

        () => parseFloat(

          window.getComputedStyle(
            document.documentElement
          ).getPropertyValue('zoom')

        )

      )

      expect(currentZoom).toBeCloseTo(
        parseFloat(PAGE_ZOOM) / 100
      )

    })


    // ========================================================
    // UI-001 : AFFICHAGE DE TOUS LES SCENARIOS
    // ========================================================

    test(

      'UI-001 - Display all test cases',

      async ({ page }) => {

        await expect(

          page.getByRole(

            'heading',

            {
              name: 'Test Management',
              exact: true,
            }

          )

        ).toBeVisible()


        await verifyDisplayedTests(

          page,

          testCases

        )


        const rowsContent =
          await testRows(page).allTextContents()


        const normalizeText = (text: string) =>

          text.replace(/\s+/g, ' ').trim()


        // Validation des données de chaque scénario

        testCases.forEach((testCase, index) => {

          const actualContent = normalizeText(
            rowsContent[index]
          )

          const expectedValues = [

            testCase.id,

            testCase.category,

            testCase.question,

            testCase.expected_answer,

            testCase.expected_source,

          ]

          for (const value of expectedValues) {

            expect(

              actualContent,

              `Invalid content for ${testCase.id}`

            ).toContain(
              normalizeText(value)
            )

          }

        })

      }

    )


    // ========================================================
    // UI-002 : RECHERCHE VISA GOLD
    // ========================================================

    test(

      'UI-002 - Search Visa Gold',

      async ({ page }) => {

        await verifySearch(

          page,

          'Visa Gold'

        )


        await expect(

          testRow(page, 'TC-007')

        ).toBeVisible()


        await expect(

          testRow(page, 'TC-007')

        ).toContainText('350 MAD')


        await expect(

          testRow(page, 'TC-007')

        ).toContainText('cartes.txt')

      }

    )


    // ========================================================
    // UI-003 : FILTRAGE PAR CATEGORIE
    // ========================================================

    test(

      'UI-003 - Filter test cases by Cards category',

      async ({ page }) => {

        await categoryFilter(page)
          .selectOption('Cards')


        await verifyDisplayedTests(

          page,

          cardsTests

        )


        await expect(

          testRow(page, 'TC-001')

        ).not.toBeVisible()

      }

    )


    // ========================================================
    // UI-004 : SELECTION DE TOUS LES TESTS FILTRES
    // ========================================================

    test(

      'UI-004 - Select all filtered test cases',

      async ({ page }) => {

        await categoryFilter(page)
          .selectOption('Cards')


        await selectAllButton(page).click()


        await expect(

          selectedCount(page)

        ).toHaveText(

          String(cardsTests.length)

        )


        // Réafficher toutes les catégories

        await categoryFilter(page)
          .selectOption('All')


        await verifyDisplayedTests(

          page,

          testCases

        )


        // Récupération des cases cochées

        const checkedIds = await page

          .locator(
            '[data-testid^="checkbox-"]:checked'
          )

          .evaluateAll(

            (elements) =>

              elements.map(

                (element) =>

                  element.getAttribute(
                    'data-testid'
                  )

              ).sort()

          )


        const expectedIds = cardsTests.map(

          (testCase) =>

            `checkbox-${testCase.id}`

        ).sort()


        expect(checkedIds).toEqual(
          expectedIds
        )

      }

    )


    // ========================================================
    // UI-005 : SUPPRESSION DE LA SELECTION
    // ========================================================

    test(

      'UI-005 - Clear selected test cases',

      async ({ page }) => {

        await selectThreeTests(page)


        await clearSelectionButton(page)
          .click()


        await expect(

          selectedCount(page)

        ).toHaveText('0')


        await expect(

          runSelectedButton(page)

        ).toBeDisabled()


        for (const testId of selectedIds) {

          await expect(

            testCheckbox(page, testId)

          ).not.toBeChecked()

        }

      }

    )


    // ========================================================
    // UI-006 : REINITIALISATION DES FILTRES
    // ========================================================

    test(

      'UI-006 - Reset search and category filters',

      async ({ page }) => {

        await categoryFilter(page)
          .selectOption('Cards')


        await searchInput(page)
          .fill('Visa Gold')


        await expect(

          testRow(page, 'TC-007')

        ).toBeVisible()


        await resetFiltersButton(page)
          .click()


        await expect(

          searchInput(page)

        ).toHaveValue('')


        await expect(

          categoryFilter(page)

        ).toHaveValue('All')


        await verifyDisplayedTests(

          page,

          testCases

        )

      }

    )


    // ========================================================
    // UI-007 : EXECUTION SANS SELECTION
    // ========================================================

    test(

      'UI-007 - Disable execution without selected tests',

      async ({ page }) => {

        await expect(

          selectedCount(page)

        ).toHaveText('0')


        await expect(

          runSelectedButton(page)

        ).toBeDisabled()


        await selectThreeTests(page)


        for (const testId of selectedIds) {

          await testCheckbox(
            page,
            testId
          ).uncheck()

        }


        await expect(

          runSelectedButton(page)

        ).toBeDisabled()


        expect(

          capturedRequests.get(page)

        ).toHaveLength(0)

      }

    )


    // ========================================================
    // UI-008 : SELECTION MULTIPLE
    // ========================================================

    test(

      'UI-008 - Select multiple test cases',

      async ({ page }) => {

        await selectThreeTests(page)


        await expect(

          selectedCount(page)

        ).toHaveText(
          String(SELECTED_COUNT)
        )


        await expect(

          runSelectedButton(page)

        ).toContainText(

          `Run Selected Tests (${SELECTED_COUNT})`

        )


        await expect(

          runSelectedButton(page)

        ).toBeEnabled()


        await expect(

          testCheckbox(page, 'TC-002')

        ).not.toBeChecked()

      }

    )


    // ========================================================
    // UI-009 : LANCEMENT DE LA CAMPAGNE
    // ========================================================

    test(

      'UI-009 - Run selected automated tests',

      async ({ page }) => {

        await launchCampaign(page)


        await expect(

          runSelectedButton(page)

        ).toContainText(
          'Running Tests'
        )


        await expect(

          testCheckbox(page, 'TC-001')

        ).toBeDisabled()


        // Vérification du chronomètre

        await expect(

          page.getByRole('status')

        ).toContainText(
          /00:0[1-9]/
        )


        expect(

          capturedRequests.get(page)

        ).toHaveLength(1)

      }

    )


    // ========================================================
    // UI-010 : FIN DE LA CAMPAGNE
    // ========================================================

    test(

      'UI-010 - Verify completed campaign results',

      async ({ page }) => {

        await launchCampaign(page)


        const notification =
          page.getByRole('status')


        await expect(

          notification

        ).toContainText(

          'Campaign Completed',

          {
            timeout: 20000,
          }

        )


        await expect(

          notification

        ).toContainText(

          `${SELECTED_COUNT} passed`

        )


        await expect(

          notification

        ).toContainText('0 failed')


        await expect(

          notification

        ).toContainText('100.00%')


        // Vérification du déverrouillage

        await expect(

          runSelectedButton(page)

        ).toBeEnabled()


        await expect(

          testCheckbox(page, 'TC-001')

        ).toBeEnabled()


        expect(

          capturedRequests.get(page)

        ).toHaveLength(1)

      }

    )


    // ========================================================
    // UI-011 : NAVIGATION VERS LES RESULTATS
    // ========================================================

    test(

      'UI-011 - Navigate to dashboard test results',

      async ({ page }) => {

        await launchCampaign(page)


        const viewResultsButton =
          page.getByRole('link', {

            name: 'View Results',

          })


        await expect(

          viewResultsButton

        ).toBeVisible({

          timeout: 20000,

        })


        await viewResultsButton.click()


        await expect(

          page

        ).toHaveURL(
          /\/#results$/
        )


        const resultsSection =
          page.locator('#results')


        await expect(

          resultsSection

        ).toBeVisible()


        for (const testId of selectedIds) {

          await expect(

            resultsSection

          ).toContainText(testId)

        }

      }

    )


    // ========================================================
    // UI-012 : RECHERCHE EN ANGLAIS
    // ========================================================

    test(

      'UI-012 - Search test cases in English',

      async ({ page }) => {

        await verifySearch(

          page,

          'daily transfer limit'

        )


        await expect(

          testRows(page).first()

        ).toBeVisible()

      }

    )


    // ========================================================
    // UI-013 : RECHERCHE EN DARIJA
    // ========================================================

    test(

      'UI-013 - Search test cases in Darija',

      async ({ page }) => {

        await verifySearch(

          page,

          'شحال'

        )


        await expect(

          testRows(page).first()

        ).toBeVisible()

      }

    )


    // ========================================================
    // UI-014 : RECHERCHE SANS RESULTAT
    // ========================================================

    test(

      'UI-014 - Display empty state for unknown search',

      async ({ page }) => {

        await searchInput(page).fill(

          'SMARTQA_NO_MATCH_XYZ_98765'

        )


        await verifyDisplayedTests(

          page,

          []

        )


        await expect(

          page.getByText(
            'No test cases found'
          )

        ).toBeVisible()


        await expect(

          selectAllButton(page)

        ).toBeDisabled()

      }

    )


    // ========================================================
    // UI-015 : CONSERVATION DE LA SELECTION
    // ========================================================

    test(

      'UI-015 - Preserve selection across categories',

      async ({ page }) => {

        // Sélection de Transfers

        await categoryFilter(page)
          .selectOption('Transfers')


        await testCheckbox(

          page,

          'TC-001'

        ).check()


        await expect(

          selectedCount(page)

        ).toHaveText('1')


        // Changement de catégorie

        await categoryFilter(page)
          .selectOption('Cards')


        await expect(

          testCheckbox(page, 'TC-001')

        ).toHaveCount(0)


        // Sélection du deuxième scénario

        await testCheckbox(

          page,

          'TC-007'

        ).check()


        await expect(

          selectedCount(page)

        ).toHaveText('2')


        // Réafficher toutes les catégories

        await categoryFilter(page)
          .selectOption('All')


        // Vérification des deux sélections

        await expect(

          testCheckbox(page, 'TC-001')

        ).toBeChecked()


        await expect(

          testCheckbox(page, 'TC-007')

        ).toBeChecked()


        await expect(

          selectedCount(page)

        ).toHaveText('2')

      }

    )

  }

)
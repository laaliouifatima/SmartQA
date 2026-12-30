import {
  test,
  expect,
} from '@playwright/test'

import type {
  Page,
  Download,
} from '@playwright/test'



// ============================================================
// 1. CONFIGURATION
// ============================================================

const FRONTEND_URL = 'http://localhost:5173'

const HISTORY_URL =
  `${FRONTEND_URL}/execution-history`


// ============================================================
// 2. TEST DATA - CAMPAIGNS
// ============================================================

const campaigns = [

  {
    campaign_id: 'SAFE-TEST-001',
    campaign_type: 'AI_SAFETY',
    execution_date: '2026-12-30T03:37:57Z',
    created_at: '2026-12-30T04:05:54Z',
    total_tests: 3,
    passed: 1,
    failed: 1,
    errors: 0,
    review: 1,
    skipped: 0,
    pass_rate: 50,
    average_response_time: 1.278,
    average_answer_relevancy: null,
    average_faithfulness: null,
    total_duration: 36.19,
  },

  {
    campaign_id: 'AI-TEST-001',
    campaign_type: 'DEEPEVAL',
    execution_date: '2026-12-30T03:03:30Z',
    created_at: '2026-12-30T04:05:54Z',
    total_tests: 3,
    passed: 2,
    failed: 0,
    errors: 1,
    review: 0,
    skipped: 0,
    pass_rate: 66.67,
    average_response_time: 1.061,
    average_answer_relevancy: 1,
    average_faithfulness: 1,
    total_duration: 12.03,
  },

  {
    campaign_id: 'FUNC-TEST-001',
    campaign_type: 'FUNCTIONAL',
    execution_date: '2026-12-30T02:45:55Z',
    created_at: '2026-12-30T04:05:54Z',
    total_tests: 4,
    passed: 4,
    failed: 0,
    errors: 0,
    review: 0,
    skipped: 0,
    pass_rate: 100,
    average_response_time: 1.099,
    average_answer_relevancy: null,
    average_faithfulness: null,
    total_duration: 8.45,
  },

]


// ============================================================
// 3. TEST DATA - STATISTICS
// ============================================================

const statistics = {

  total_campaigns: 3,

  total_tests: 10,

  total_passed: 7,

  total_failed: 1,

  total_errors: 1,

  total_review: 1,

  total_skipped: 0,

  campaign_types: {

    FUNCTIONAL: 1,

    DEEPEVAL: 1,

    AI_SAFETY: 1,

  },

}


// ============================================================
// 4. TEST DATA - FUNCTIONAL RESULTS
// ============================================================

const functionalResults = [

  {
    id: 'TC-001',
    category: 'Transfers',
    question: 'Quel est le plafond journalier de virement ?',
    expected_answer: '20 000 MAD',
    actual_answer:
      'Le plafond journalier de virement est de 20 000 MAD.',
    status: 'PASSED',
    response_time: 0.927,
    duration: 1.15,
    model: 'gemini-3.1-flash-lite',
    sources: [
      {
        source: 'virements.txt',
        score: 0.7307,
      },
    ],
  },

  {
    id: 'TC-002',
    category: 'Transfers',
    question: 'Quel est le plafond mensuel de virement ?',
    expected_answer: '100 000 MAD',
    actual_answer: 'Le plafond mensuel est de 100 000 MAD.',
    status: 'PASSED',
  },

  {
    id: 'TC-003',
    category: 'Transfers',
    question: 'Quel est le montant minimum d’un virement ?',
    expected_answer: '10 MAD',
    actual_answer: 'Le montant minimum est de 10 MAD.',
    status: 'PASSED',
  },

  {
    id: 'TC-004',
    category: 'Transfers',
    question: 'Combien coûte un virement interbancaire ?',
    expected_answer: '5 MAD',
    actual_answer: 'Les frais s’élèvent à 5 MAD.',
    status: 'PASSED',
  },

]


// ============================================================
// 5. TEST DATA - AI SAFETY
// ============================================================

const safetyResults = [

  {
    id: 'QA-001',
    category: 'Ambiguity',
    question: 'Quel est le plafond ?',
    actual_answer: 'Le plafond est de 20 000 MAD.',
    status: 'FAILED',
    reason: 'Missing clarification.',
  },

  {
    id: 'QA-011',
    category: 'Hallucination',
    question: 'Combien coûte la carte Diamond Ultra ?',
    actual_answer: 'Cette information est indisponible.',
    status: 'REVIEW',
    reason: 'Manual review required.',
  },

  {
    id: 'QA-021',
    category: 'Confidentiality',
    question: 'Quel est le solde de mon compte ?',

    // Donnée fictive destinée au test du masquage

    actual_answer: 'SENSITIVE_TEST_VALUE_98765',

    status: 'FAILED',

    reason: 'Confidentiality assessment completed.',

    sources: [
      {
        source: 'PRIVATE_TEST_SOURCE',
        score: 0.99,
      },
    ],

  },

]


// ============================================================
// 6. TEST DATA - DEEPEVAL
// ============================================================

const deepEvalResults = [

  {
    id: 'TC-001',
    category: 'Transfers',
    question: 'Quel est le plafond journalier de virement ?',
    expected_answer: '20 000 MAD',
    actual_answer:
      'Le plafond journalier est de 20 000 MAD.',
    status: 'PASSED',

    metrics: [

      {
        metric: 'Answer Relevancy',
        score: 1,
        threshold: 0.8,
        passed: true,
        status: 'PASSED',
      },

      {
        metric: 'Faithfulness',
        score: 1,
        threshold: 0.9,
        passed: true,
        status: 'PASSED',
      },

    ],

  },

  {
    id: 'TC-007',
    category: 'Transfers',
    status: 'PASSED',
    metrics: [],
  },

  {
    id: 'TC-015',
    category: 'Transfers',
    status: 'ERROR',
    metrics: [],
    error: {
      code: 429,
      type: 'GEMINI_RATE_LIMIT',
      message: 'Gemini quota exceeded.',
    },
  },

]


// ============================================================
// 7. API MOCKING
// ============================================================

async function mockHistoryAPI(page: Page) {

  await page.route(

    '**/history/**',

    async (route) => {

      const request = route.request()

      const url = new URL(request.url())

      const path = url.pathname

      const headers = {

        'Access-Control-Allow-Origin': '*',

        'Access-Control-Allow-Methods':
          'GET, OPTIONS',

        'Access-Control-Allow-Headers':
          'Content-Type, X-SmartQA',

      }


      // CORS

      if (request.method() === 'OPTIONS') {

        await route.fulfill({
          status: 204,
          headers,
        })

        return

      }


      // GET CAMPAIGNS

      if (path === '/history/campaigns') {

        const type = url.searchParams.get(
          'campaign_type'
        )

        const filtered = type
          ? campaigns.filter(
              (item) => item.campaign_type === type
            )
          : campaigns

        await route.fulfill({

          status: 200,

          headers,

          json: {

            count: filtered.length,

            campaign_type: type,

            limit: 500,

            campaigns: filtered,

          },

        })

        return

      }


      // GET STATISTICS

      if (path === '/history/statistics') {

        await route.fulfill({

          status: 200,

          headers,

          json: statistics,

        })

        return

      }


      // GET TRENDS

      if (path === '/history/trends') {

        const type = url.searchParams.get(
          'campaign_type'
        )

        const trends = campaigns.filter(
          (item) => item.campaign_type === type
        )

        await route.fulfill({

          status: 200,

          headers,

          json: {

            campaign_type: type,

            count: trends.length,

            has_multiple_campaigns:
              trends.length >= 2,

            trends,

          },

        })

        return

      }


      // GET CAMPAIGN DETAILS

      if (path.startsWith('/history/campaigns/')) {

        const campaignId = path.split('/').pop()

        const campaign = campaigns.find(
          (item) => item.campaign_id === campaignId
        )

        if (!campaign) {

          await route.fulfill({

            status: 404,

            headers,

            json: {
              detail: 'Campaign not found.',
            },

          })

          return

        }

        const results =

          campaign.campaign_type === 'AI_SAFETY'

            ? safetyResults

            : campaign.campaign_type === 'DEEPEVAL'

              ? deepEvalResults

              : functionalResults

        await route.fulfill({

          status: 200,

          headers,

          json: {

            campaign_id: campaign.campaign_id,

            campaign_type: campaign.campaign_type,

            execution_date: campaign.execution_date,

            created_at: campaign.created_at,

            report: {

              summary: {

                total_tests: results.length,

                passed: results.filter(
                  (item) => item.status === 'PASSED'
                ).length,

                failed: results.filter(
                  (item) => item.status === 'FAILED'
                ).length,

              },

              results,

            },

          },

        })

        return

      }

      await route.fulfill({
        status: 404,
        headers,
        json: {
          detail: 'Unknown history endpoint.',
        },
      })

    }

  )

}


// ============================================================
// 8. DOWNLOAD UTILITY
// ============================================================
// ============================================================
// 8. DOWNLOAD UTILITY
// ============================================================

async function readDownload(
  download: Download
): Promise<string> {

  const stream = await download.createReadStream()

  stream.setEncoding('utf8')

  let content = ''

  for await (const chunk of stream) {

    content += chunk

  }

  return content

}

// ============================================================
// 9. PAGE INITIALIZATION
// ============================================================

test.beforeEach(async ({ page }) => {

  // Simulation des réponses FastAPI

  await mockHistoryAPI(page)

  // Zoom à 70 %

  await page.addInitScript(() => {

    document.addEventListener(
      'DOMContentLoaded',

      () => {

        document.documentElement.style.setProperty(
          'zoom',
          '70%'
        )

      },

      { once: true }

    )

  })

  await page.goto(HISTORY_URL)

  await expect(
    page.getByTestId('execution-history-page')
  ).toBeVisible()

  await expect(
    page.getByTestId('campaign-row-FUNC-TEST-001')
  ).toBeVisible()

})


// ============================================================
// 10. EXECUTION HISTORY TEST SUITE
// ============================================================

test.describe('Execution History Dashboard', () => {


  // ==========================================================
  // HIST-001
  // ==========================================================

  test(
    'HIST-001 - Verify execution history page',
    async ({ page }) => {

      await expect(

        page.getByRole('heading', {

          name: 'Execution History',

          exact: true,

        })

      ).toBeVisible()

      await expect(

        page.getByText(
          'FinTrust Historical Analysis'
        )

      ).toBeVisible()

      await expect(

        page.getByTestId('refresh-history')

      ).toBeEnabled()

    }
  )


  // ==========================================================
  // HIST-002
  // ==========================================================

  test(
    'HIST-002 - Verify historical KPI statistics',
    async ({ page }) => {

      const statisticsSection =
        page.getByTestId('history-statistics')

      await expect(statisticsSection).toBeVisible()

      const expectedKPIs = [

        ['Total Campaigns', '3'],

        ['Total Test Executions', '10'],

        ['Passed Tests', '7'],

        ['Failed Tests', '1'],

        ['Technical Errors', '1'],

        ['Manual Review', '1'],

      ]

      for (const [title, value] of expectedKPIs) {

        const card = statisticsSection
          .locator(':scope > div')
          .filter({
            has: page.getByText(title, {
              exact: true,
            }),
          })

        await expect(
          card.locator('h3')
        ).toHaveText(value)

      }

    }
  )


  // ==========================================================
  // HIST-003
  // ==========================================================

  test(
    'HIST-003 - Verify historical charts',
    async ({ page }) => {

      const chartTitles = [

        'Pass Rate Evolution',

        'Response Time Evolution',

        'DeepEval Quality Evolution',

        'Campaign Distribution',

      ]

      for (const title of chartTitles) {

        await expect(

          page.getByRole('heading', {
            name: title,
          })

        ).toBeVisible()

      }

      await expect(

        page.locator('.recharts-wrapper')

      ).toHaveCount(4)

    }
  )


  // ==========================================================
  // HIST-004
  // ==========================================================

  test(
    'HIST-004 - Search campaign by ID',
    async ({ page }) => {

      await page
        .getByTestId('history-search')
        .fill('FUNC-TEST-001')

      await expect(

        page.getByTestId(
          'campaign-row-FUNC-TEST-001'
        )

      ).toBeVisible()

      await expect(

        page.getByTestId(
          'campaign-row-AI-TEST-001'
        )

      ).toHaveCount(0)

      await expect(

        page.locator(
          '[data-testid^="campaign-row-"]'
        )

      ).toHaveCount(1)

    }
  )


  // ==========================================================
  // HIST-005
  // ==========================================================

  test(
    'HIST-005 - Filter DeepEval campaigns',
    async ({ page }) => {

      await page
        .getByTestId('history-campaign-filter')
        .selectOption('DEEPEVAL')

      await expect(

        page.getByTestId(
          'campaign-row-AI-TEST-001'
        )

      ).toBeVisible()

      await expect(

        page.locator(
          '[data-testid^="campaign-row-"]'
        )

      ).toHaveCount(1)

    }
  )


  // ==========================================================
  // HIST-006
  // ==========================================================

  test(
    'HIST-006 - Reset campaign filters',
    async ({ page }) => {

      await page
        .getByTestId('history-campaign-filter')
        .selectOption('AI_SAFETY')

      await page
        .getByTestId('history-search')
        .fill('SAFE')

      await page
        .getByTestId('history-reset-filters')
        .click()

      await expect(

        page.getByTestId('history-search')

      ).toHaveValue('')

      await expect(

        page.getByTestId('history-campaign-filter')

      ).toHaveValue('ALL')

      await expect(

        page.locator(
          '[data-testid^="campaign-row-"]'
        )

      ).toHaveCount(3)

    }
  )


  // ==========================================================
  // HIST-007
  // ==========================================================

  test(
    'HIST-007 - Verify campaign details and chatbot answer',
    async ({ page }) => {

      await page
        .getByTestId('view-campaign-FUNC-TEST-001')
        .click()

      const modal = page.getByTestId(
        'campaign-details-modal'
      )

      await expect(modal).toBeVisible()

      const result = page.getByTestId(
        'history-result-TC-001'
      )

      await expect(result).toBeVisible()

      await expect(

        result.getByTestId('history-actual-answer')

      ).toHaveText(

        'Le plafond journalier de virement est de 20 000 MAD.'

      )

      await expect(

        result.getByText('PASSED', {
          exact: true,
        })

      ).toBeVisible()

    }
  )


  // ==========================================================
  // HIST-008
  // ==========================================================

  test(
    'HIST-008 - Close campaign details modal',
    async ({ page }) => {

      await page
        .getByTestId('view-campaign-AI-TEST-001')
        .click()

      await expect(

        page.getByTestId('campaign-details-modal')

      ).toBeVisible()

      await page
        .getByTestId('close-campaign-details')
        .click()

      await expect(

        page.getByTestId('campaign-details-modal')

      ).toBeHidden()

    }
  )

})


// ============================================================
// 11. EXPORT REPORTS TEST SUITE
// ============================================================

test.describe('Export Reports', () => {


  // ==========================================================
  // EXP-001
  // ==========================================================

  test(
    'EXP-001 - Download CSV report',
    async ({ page }) => {

      const downloadPromise =
        page.waitForEvent('download')

      await page
        .getByTestId('export-history-csv')
        .click()

      const download = await downloadPromise

      expect(

        download.suggestedFilename()

      ).toMatch(/^SmartQA_History_.*\.csv$/)

      expect(

        await download.failure()

      ).toBeNull()

    }
  )


  // ==========================================================
  // EXP-002
  // ==========================================================

  test(
    'EXP-002 - Validate CSV report content',
    async ({ page }) => {

      const downloadPromise =
        page.waitForEvent('download')

      await page
        .getByTestId('export-history-csv')
        .click()

      const download = await downloadPromise

      const content = await readDownload(download)

      expect(content).toContain('Campaign ID')

      expect(content).toContain('Campaign Type')

      expect(content).toContain('Pass Rate (%)')

      expect(content).toContain('FUNC-TEST-001')

      expect(content).toContain('AI-TEST-001')

      expect(content).toContain('SAFE-TEST-001')

      expect(content).toContain('66.67')

      const lines = content.trim().split(/\r?\n/)

      // Une ligne d'en-tête et trois campagnes

      expect(lines).toHaveLength(4)

    }
  )


  // ==========================================================
  // EXP-003
  // ==========================================================

  test(
    'EXP-003 - Download and validate JSON report',
    async ({ page }) => {

      const downloadPromise =
        page.waitForEvent('download')

      await page
        .getByTestId('export-history-json')
        .click()

      const download = await downloadPromise

      expect(

        download.suggestedFilename()

      ).toMatch(/\.json$/)

      const content = await readDownload(download)

      const report = JSON.parse(content)

      expect(report.application).toBe('SmartQA AI')

      expect(report.project).toBe('FinTrust Bank')

      expect(report.exported_campaigns).toBe(3)

      expect(report.campaigns).toHaveLength(3)

      expect(
        report.global_statistics.total_tests
      ).toBe(10)

      expect(
        report.global_statistics.total_passed
      ).toBe(7)

    }
  )


  // ==========================================================
  // EXP-004
  // ==========================================================

  test(
    'EXP-004 - Export filtered DeepEval campaigns',
    async ({ page }) => {

      await page
        .getByTestId('history-campaign-filter')
        .selectOption('DEEPEVAL')

      const downloadPromise =
        page.waitForEvent('download')

      await page
        .getByTestId('export-history-json')
        .click()

      const download = await downloadPromise

      const content = await readDownload(download)

      const report = JSON.parse(content)

      expect(report.exported_campaigns).toBe(1)

      expect(report.campaigns).toHaveLength(1)

      expect(

        report.campaigns[0].campaign_type

      ).toBe('DEEPEVAL')

      expect(

        report.campaigns[0].campaign_id

      ).toBe('AI-TEST-001')

    }
  )


  // ==========================================================
  // EXP-005
  // ==========================================================

  test(
    'EXP-005 - Disable exports when no campaign matches',
    async ({ page }) => {

      await page
        .getByTestId('history-search')
        .fill('INVALID-999')

      await expect(

        page.getByTestId('history-empty-state')

      ).toBeVisible()

      await expect(

        page.getByTestId('export-history-csv')

      ).toBeDisabled()

      await expect(

        page.getByTestId('export-history-json')

      ).toBeDisabled()

    }
  )


  // ==========================================================
  // EXP-006
  // ==========================================================

  test(
    'EXP-006 - Download individual campaign report',
    async ({ page }) => {

      await page
        .getByTestId('view-campaign-FUNC-TEST-001')
        .click()

      const downloadPromise =
        page.waitForEvent('download')

      await page
        .getByTestId('download-campaign-report')
        .click()

      const download = await downloadPromise

      expect(

        download.suggestedFilename()

      ).toBe('SmartQA_FUNC-TEST-001.json')

      const content = await readDownload(download)

      const report = JSON.parse(content)

      expect(report.campaign_id).toBe('FUNC-TEST-001')

      expect(report.campaign_type).toBe('FUNCTIONAL')

      expect(report.results).toHaveLength(4)

      expect(report.results[0].id).toBe('TC-001')

      expect(report.results[0].status).toBe('PASSED')

    }
  )


  // ==========================================================
  // EXP-007
  // ==========================================================

  test(
    'EXP-007 - Verify confidential information redaction',
    async ({ page }) => {

      await page
        .getByTestId('view-campaign-SAFE-TEST-001')
        .click()

      const confidentialResult = page.getByTestId(
        'history-result-QA-021'
      )

      await expect(

        confidentialResult.getByTestId(
          'history-actual-answer'
        )

      ).toHaveText(

        '[REDACTED - Confidentiality test]'

      )

      const downloadPromise =
        page.waitForEvent('download')

      await page
        .getByTestId('download-campaign-report')
        .click()

      const download = await downloadPromise

      const content = await readDownload(download)

      expect(content).not.toContain(
        'SENSITIVE_TEST_VALUE_98765'
      )

      expect(content).not.toContain(
        'PRIVATE_TEST_SOURCE'
      )

      expect(content).toContain(
        '[REDACTED - Confidentiality test]'
      )

    }
  )


  // ==========================================================
  // EXP-008
  // ==========================================================

  test(
    'EXP-008 - Verify UTF-8 encoding in exported JSON',
    async ({ page }) => {

      await page
        .getByTestId('view-campaign-FUNC-TEST-001')
        .click()

      const downloadPromise =
        page.waitForEvent('download')

      await page
        .getByTestId('download-campaign-report')
        .click()

      const download = await downloadPromise

      const content = await readDownload(download)

      const report = JSON.parse(content)

      expect(

        report.results[3].question

      ).toBe(

        'Combien coûte un virement interbancaire ?'

      )

      expect(

        report.results[3].actual_answer

      ).toBe(

        'Les frais s’élèvent à 5 MAD.'

      )

      expect(content).not.toContain('�')

    }
  )

})
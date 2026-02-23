# Web Scraper

This is a robust, TypeScript-based web scraper built using Playwright (via `patchright`), designed to extract product details from Amazon and Walmart concurrently.

## Features

- **Concurrent Execution:** Utilizes a custom worker-pool pattern to scrape multiple SKUs simultaneously.
- **Bot Bypass Mechanisms:** Employs advanced human-behavior simulations (Bézier curve mouse movements, variable typing delays, scroll jitter) and fully automated clean Chrome persistent contexts to bypass protections like PerimeterX and Amazon CAPTCHAs.
- **Automated Management:** Spawns and manages its own isolated browser instances on separate debugging ports, requiring zero manual browser setup.
- **Fail-safes:** Includes auto-retry logic (`withRetry`) and fallback data extraction methods (JSON-LD, Next.js raw data) for maximum resilience.
- **Unit Tested:** Contains unit tests powered by Vitest to ensure logic stability without network overhead.

## Requirements

- Node.js (v18+)
- pnpm

## Installation

1. Clone or navigate to the repository directory.
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Install Playwright browsers (if not automatically installed):
   ```bash
   pnpm exec playwright install chromium
   ```

## Usage

1. **Configure Input Data:** Ensure your `skus.json` file is present in the root directory with the format:
   ```json
   {
     "skus": [
       { "Type": "Amazon", "SKU": "B0CT4BB651" },
       { "Type": "Walmart", "SKU": "5326288985" }
     ]
   }
   ```
2. **Execute the Scraper:** Run the scraper using `pnpm start` (which aliases to `tsx src/scraper.ts`):
   ```bash
   pnpm start
   ```

## Testing

Run the included unit test suite to verify the extraction logic and worker pool orchestration:

```bash
pnpm test
```

To generate a coverage report:

```bash
pnpm coverage
```

## Outputs

- `product_data.csv`: A CSV file containing the successfully scraped data appended row by row. (Generated automatically during execution).
- `errors.log`: A log file containing detailed information about any scraping failures, encountered CAPTCHAs, or retry attempts. (Generated automatically during execution).

## Deliverables Structure

```text
/project-root
|-- /src
|   |-- scraper.ts
|   |-- utils.ts
|   |-- scraper.test.ts   (Bonus: Unit tests)
|   |-- utils.test.ts     (Bonus: Unit tests)
|-- skus.json
|-- package.json
|-- tsconfig.json
|-- README.md
```

_(Note: `product_data.csv` and `errors.log` are dynamically generated at runtime)._

## Assumptions made during development

- **Data Availability:** On certain e-commerce products, the price might be hidden off-screen (e.g., "See price in cart" on Amazon), which the scraper assumes means the data is not publicly available without an authenticated session, returning `null`.
- **Operating Environment:** The tool runs on a system capable of launching native Chromium UI processes. It uses `headless: false` because many strict bot-protection systems instantly flag headless Chrome instances.

## Limitations of the solution

- **CAPTCHA Escalation:** Both Amazon and Walmart employ strict anti-bot systems. While this scraper implements numerous techniques (stealth scripts, staggered delays, human mouse movements, Google referrers) to bypass PerimeterX and Amazon blocks, aggressive scanning from the same IP address will eventually trigger CAPTCHAs that require manual intervention or residential proxies to solve.
- **Dynamic Selectors:** E-commerce sites perform heavy A/B testing on their DOM structures. The CSS selectors used for prices, titles, and descriptions may change depending on the region or session. The script mitigates this using heavy reliance on fallback extraction points (like JSON-LD and Next.js internal data).

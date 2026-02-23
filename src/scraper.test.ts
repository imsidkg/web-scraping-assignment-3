import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  runSingleAmazonExtraction,
  processAmazonConcurrent,
  SkuInput,
} from "./scraper";
import * as utils from "./utils";

// Mock the util functions so we don't actually launch browsers or write files
vi.mock("./utils", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./utils")>();
  return {
    ...actual,
    createBrowser: vi.fn(),
    createContext: vi.fn(),
    applyStealthScripts: vi.fn(),
    simulateHumanBehavior: vi.fn(),
    writeToCSV: vi.fn(),
    logError: vi.fn(),
    sleep: vi.fn(), // Mock sleep to make tests instant
  };
});

describe("Scraper", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("runSingleAmazonExtraction", () => {
    it("should handle cases where no data is available for an Amazon item (missing DOM elements)", async () => {
      // Create a mock page where every selector interaction fails or returns null
      const mockPage = {
        goto: vi.fn().mockResolvedValue(true),
        $: vi.fn().mockResolvedValue(null), // No CAPTCHA button
        waitForSelector: vi.fn().mockRejectedValue(new Error("Timeout")), // Search box doesn't load
        $eval: vi.fn().mockRejectedValue(new Error("DOM Element not found")),
        close: vi.fn().mockResolvedValue(true),
        keyboard: { type: vi.fn(), press: vi.fn() },
        url: vi.fn().mockReturnValue("https://www.amazon.com/"),
        title: vi.fn().mockResolvedValue("Amazon"),
      };

      const mockContext = {
        newPage: vi.fn().mockResolvedValue(mockPage),
        close: vi.fn().mockResolvedValue(true),
      };

      const mockBrowser = {
        close: vi.fn().mockResolvedValue(true),
      };

      // Mock createContext to return our mockContext
      vi.mocked(utils.createContext).mockResolvedValue(mockContext as any);

      const result = await runSingleAmazonExtraction(
        mockBrowser,
        "MISSING_SKU",
      );

      // The search-based flow throws when search box is not found, so result should be null
      expect(result).toBeNull();

      // Assert that it safely closed the page
      expect(mockPage.close).toHaveBeenCalled();
    });
  });

  describe("processAmazonConcurrent", () => {
    it("should spawn the correct number of workers and process all SKUs", async () => {
      // Mock createBrowser to return a fake browser
      const mockBrowser = { close: vi.fn().mockResolvedValue(true) };
      vi.mocked(utils.createBrowser).mockResolvedValue(mockBrowser as any);

      // Create a mock page state that succeeds
      const mockPage = {
        goto: vi.fn().mockResolvedValue(true),
        $: vi.fn().mockResolvedValue(null),
        waitForSelector: vi.fn().mockResolvedValue({
          click: vi.fn().mockResolvedValue(true),
          scrollIntoViewIfNeeded: vi.fn().mockResolvedValue(true),
        }),
        $eval: vi.fn().mockResolvedValue("Mock Data"),
        close: vi.fn().mockResolvedValue(true),
        keyboard: {
          type: vi.fn().mockResolvedValue(true),
          press: vi.fn().mockResolvedValue(true),
        },
        url: vi.fn().mockReturnValue("https://www.amazon.com/s?k=test"),
        title: vi.fn().mockResolvedValue("Amazon.com"),
        waitForNavigation: vi.fn().mockResolvedValue(true),
      };
      const mockContext = {
        newPage: vi.fn().mockResolvedValue(mockPage),
        close: vi.fn().mockResolvedValue(true),
      };
      vi.mocked(utils.createContext).mockResolvedValue(mockContext as any);

      const testSkus: SkuInput[] = [
        { Type: "Amazon", SKU: "1" },
        { Type: "Amazon", SKU: "2" },
        { Type: "Amazon", SKU: "3" },
        { Type: "Amazon", SKU: "4" },
        { Type: "Amazon", SKU: "5" },
      ];

      // Run concurrency with a limit of 2
      await processAmazonConcurrent(testSkus, 2);

      // Worker pool should spawn exactly 2 workers (the concurrency limit)
      expect(utils.createBrowser).toHaveBeenCalledTimes(2);

      // Worker IDs should be offset by 100 (100, 101)
      expect(utils.createBrowser).toHaveBeenCalledWith(false, undefined, 100);
      expect(utils.createBrowser).toHaveBeenCalledWith(false, undefined, 101);

      // We had 5 SKUs, so writeToCSV should be called 5 times
      expect(utils.writeToCSV).toHaveBeenCalledTimes(5);

      // Both browsers should be closed at the end
      expect(mockBrowser.close).toHaveBeenCalledTimes(2);
    });
  });
});

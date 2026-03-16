import { AnalyzerData } from "@/types/analyzer";

const DEMO_DATA: AnalyzerData = {
  symbol: "AAPL",
  company_name: "Apple Inc.",
  current_price: 192.53,
  generated_at: "2026-03-16T10:00:00",
  iv_rank: 42.3,
  atm_iv: 24.8,
  primary_support: 187.50,
  primary_resistance: 198.25,
  technical_levels: {
    support: [
      { level: 187.50, type: "50-DMA" },
      { level: 183.20, type: "Swing Low" },
      { level: 178.90, type: "200-DMA" },
    ],
    resistance: [
      { level: 198.25, type: "Swing High" },
      { level: 203.60, type: "Swing High" },
    ],
  },
  puts: {
    "1W": [
      { strike: 190.00, expiry: "2026-03-20", dte: 4, bid: 1.15, ask: 1.25, mid: 1.20, volume: 342, open_interest: 1205, iv: 26.1, delta: -0.285, premium_yield: 0.63, annual_yield: 57.5, kelly: 0.045, score: 72.4 },
      { strike: 187.50, expiry: "2026-03-20", dte: 4, bid: 0.52, ask: 0.58, mid: 0.55, volume: 189, open_interest: 876, iv: 25.3, delta: -0.182, premium_yield: 0.29, annual_yield: 26.7, kelly: 0.028, score: 61.2 },
    ],
    "2W": [
      { strike: 190.00, expiry: "2026-03-27", dte: 11, bid: 2.10, ask: 2.25, mid: 2.18, volume: 567, open_interest: 2340, iv: 25.8, delta: -0.310, premium_yield: 1.15, annual_yield: 38.0, kelly: 0.068, score: 78.1 },
      { strike: 187.50, expiry: "2026-03-27", dte: 11, bid: 1.30, ask: 1.42, mid: 1.36, volume: 423, open_interest: 1890, iv: 24.9, delta: -0.225, premium_yield: 0.73, annual_yield: 24.1, kelly: 0.052, score: 68.5 },
      { strike: 185.00, expiry: "2026-03-27", dte: 11, bid: 0.75, ask: 0.85, mid: 0.80, volume: 312, open_interest: 1456, iv: 24.2, delta: -0.165, premium_yield: 0.43, annual_yield: 14.3, kelly: 0.035, score: 55.3 },
    ],
    "1M": [
      { strike: 190.00, expiry: "2026-04-17", dte: 32, bid: 3.80, ask: 4.00, mid: 3.90, volume: 892, open_interest: 4521, iv: 26.4, delta: -0.355, premium_yield: 2.05, annual_yield: 23.4, kelly: 0.092, score: 82.6 },
      { strike: 187.50, expiry: "2026-04-17", dte: 32, bid: 2.65, ask: 2.80, mid: 2.73, volume: 678, open_interest: 3890, iv: 25.6, delta: -0.280, premium_yield: 1.45, annual_yield: 16.6, kelly: 0.075, score: 74.3 },
      { strike: 185.00, expiry: "2026-04-17", dte: 32, bid: 1.80, ask: 1.95, mid: 1.88, volume: 534, open_interest: 2980, iv: 25.0, delta: -0.215, premium_yield: 1.02, annual_yield: 11.6, kelly: 0.058, score: 63.8 },
      { strike: 182.50, expiry: "2026-04-17", dte: 32, bid: 1.15, ask: 1.28, mid: 1.22, volume: 345, open_interest: 2120, iv: 24.5, delta: -0.168, premium_yield: 0.67, annual_yield: 7.6, kelly: 0.040, score: 52.1 },
    ],
  },
  calls: {
    "1W": [
      { strike: 195.00, expiry: "2026-03-20", dte: 4, bid: 1.05, ask: 1.15, mid: 1.10, volume: 298, open_interest: 1102, iv: 25.5, delta: 0.305, premium_yield: 0.56, annual_yield: 51.5, kelly: 0.042, score: 70.8 },
      { strike: 197.50, expiry: "2026-03-20", dte: 4, bid: 0.42, ask: 0.50, mid: 0.46, volume: 156, open_interest: 780, iv: 24.8, delta: 0.195, premium_yield: 0.23, annual_yield: 21.2, kelly: 0.023, score: 58.4 },
    ],
    "2W": [
      { strike: 195.00, expiry: "2026-03-27", dte: 11, bid: 1.95, ask: 2.10, mid: 2.03, volume: 512, open_interest: 2180, iv: 25.2, delta: 0.330, premium_yield: 1.04, annual_yield: 34.5, kelly: 0.065, score: 76.2 },
      { strike: 197.50, expiry: "2026-03-27", dte: 11, bid: 1.12, ask: 1.24, mid: 1.18, volume: 389, open_interest: 1670, iv: 24.5, delta: 0.240, premium_yield: 0.60, annual_yield: 19.8, kelly: 0.048, score: 65.9 },
      { strike: 200.00, expiry: "2026-03-27", dte: 11, bid: 0.58, ask: 0.68, mid: 0.63, volume: 267, open_interest: 1230, iv: 24.0, delta: 0.172, premium_yield: 0.32, annual_yield: 10.4, kelly: 0.030, score: 52.7 },
    ],
    "1M": [
      { strike: 195.00, expiry: "2026-04-17", dte: 32, bid: 3.55, ask: 3.75, mid: 3.65, volume: 845, open_interest: 4280, iv: 26.0, delta: 0.370, premium_yield: 1.87, annual_yield: 21.4, kelly: 0.088, score: 80.5 },
      { strike: 197.50, expiry: "2026-04-17", dte: 32, bid: 2.40, ask: 2.58, mid: 2.49, volume: 623, open_interest: 3560, iv: 25.3, delta: 0.295, premium_yield: 1.26, annual_yield: 14.4, kelly: 0.070, score: 72.1 },
      { strike: 200.00, expiry: "2026-04-17", dte: 32, bid: 1.55, ask: 1.70, mid: 1.63, volume: 478, open_interest: 2740, iv: 24.7, delta: 0.230, premium_yield: 0.81, annual_yield: 9.3, kelly: 0.052, score: 61.5 },
      { strike: 202.50, expiry: "2026-04-17", dte: 32, bid: 0.95, ask: 1.08, mid: 1.02, volume: 312, open_interest: 1980, iv: 24.2, delta: 0.178, premium_yield: 0.50, annual_yield: 5.7, kelly: 0.035, score: 49.8 },
    ],
  },
};

export default DEMO_DATA;

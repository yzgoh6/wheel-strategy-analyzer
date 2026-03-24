export interface OptionEntry {
  strike: number;
  expiry: string;
  dte: number;
  bid: number;
  ask: number;
  mid: number;
  volume: number;
  open_interest: number;
  iv: number;
  delta: number;
  pop: number;
  premium_yield: number;
  annual_yield: number;
  kelly: number;
  crosses_earnings?: boolean;
  score: number;
}

export interface TechnicalLevel {
  level: number;
  type: string;
}

export interface TechnicalLevels {
  support: TechnicalLevel[];
  resistance: TechnicalLevel[];
}

export interface WheelSummary {
  cost_basis: number;
  current_price: number;
  unrealized_pnl: number;
  unrealized_pct: number;
  breakeven: number;
  next_call_premium: number;
  effective_basis: number;
}

export interface AnalyzerData {
  symbol: string;
  company_name: string;
  current_price: number;
  generated_at: string;
  iv_rank: number;
  atm_iv: number;
  primary_support: number;
  primary_resistance: number;
  technical_levels: TechnicalLevels;
  earnings_date?: string | null;
  puts: Record<string, OptionEntry[]>;
  calls: Record<string, OptionEntry[]>;
  wheel_summary?: WheelSummary;
}

export interface WatchlistEntry {
  symbol: string;
  data: AnalyzerData;
  loading: boolean;
}

export type Leg = "PUT" | "CALL";
export type DteBucket = "1W" | "2W" | "1M";

export interface Snapshot {
  source: string;
  sample_time_utc: string | null;
  eg4_timestamp: string | number | null;
  age_seconds: number | null;
  stale: boolean;
  online: boolean | null;
  solar_input_w: number;
  load_w: number;
  battery_soc_pct: number | null;
  battery_charge_w: number;
  battery_discharge_w: number;
  battery_net_w: number;
  grid_w: number;
}

export interface TodayPoint {
  timestamp_utc: string;
  timestamp_ms: number;
  solar_input_w: number;
  load_w: number;
  battery_charge_w: number;
  battery_discharge_w: number;
  battery_net_w: number;
  soc: number | null;
}

export interface TodayResponse {
  timezone: string;
  date: string;
  points: TodayPoint[];
}

export interface DailyRow {
  date: string;
  solar_kwh: number | null;
  load_kwh: number | null;
  eps_kwh: number | null;
  battery_charge_kwh: number | null;
  battery_discharge_kwh: number | null;
  peak_solar_w: number;
  peak_load_w: number;
  min_soc: number | null;
  max_soc: number | null;
  sample_count: number;
  coverage_pct: number;
  partial: boolean;
  gap_count: number;
  longest_gap_seconds: number | null;
}

export interface DailyResponse {
  timezone: string;
  energy_counter_scale: number;
  energy_counter_scale_validated: boolean;
  load_counter_candidates: string[];
  days: DailyRow[];
}

export interface MonthlyRow {
  month: string;
  day_count: number;
  partial_day_count: number;
  solar_kwh: number;
  load_kwh: number;
  battery_charge_kwh: number;
  battery_discharge_kwh: number;
  solar_to_load_ratio: number | null;
}

export interface YtdPoint {
  date: string;
  solar_kwh: number;
  load_kwh: number;
}

export interface MonthlyResponse {
  timezone: string;
  months: MonthlyRow[];
  ytd: YtdPoint[];
}

export interface BatteryResponse {
  timezone: string;
  capacity_configured: boolean;
  days: Pick<
    DailyRow,
    "date" | "min_soc" | "max_soc" | "battery_charge_kwh" | "battery_discharge_kwh" | "partial"
  >[];
}

export interface DataQualityResponse {
  sample_count: number;
  first_sample_utc: string | null;
  last_sample_utc: string | null;
  latest_sample_age_seconds: number | null;
  days: Pick<
    DailyRow,
    "date" | "sample_count" | "coverage_pct" | "partial" | "gap_count" | "longest_gap_seconds"
  >[];
}

export interface UnusualDaysResponse {
  timezone: string;
  top_solar_days: DailyRow[];
  low_solar_days: DailyRow[];
  high_load_days: DailyRow[];
  largest_load_spikes: DailyRow[];
  lowest_soc_days: DailyRow[];
  longest_gap_days: DailyRow[];
  solar_surplus_days: (DailyRow & { solar_load_margin_kwh: number })[];
  solar_deficit_days: (DailyRow & { solar_load_margin_kwh: number })[];
}

export interface DashboardData {
  snapshot: Snapshot;
  today: TodayResponse;
  daily: DailyResponse;
  monthly: MonthlyResponse;
  battery: BatteryResponse;
  quality: DataQualityResponse;
  unusual: UnusualDaysResponse;
}

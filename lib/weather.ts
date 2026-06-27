/**
 * Weather data via Open-Meteo (free, no API key).
 * https://open-meteo.com/en/docs
 */
import { weather as cfg } from "./config";

/** Simplified icon family used by the dashboard's CSS-drawn weather glyphs. */
export type IconType = "sun" | "partly" | "cloud" | "rain";

export interface CurrentWeather {
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  description: string;
  icon: string;
  iconType: IconType;
  isDay: boolean;
  windSpeed: number;
  humidity: number;
}

export interface DailyForecast {
  date: string; // ISO date
  weekday: string; // e.g. "Mon"
  high: number;
  low: number;
  weatherCode: number;
  description: string;
  icon: string;
  iconType: IconType;
  precipProbability: number;
}

export interface WeatherData {
  locationName: string;
  unit: string;
  current: CurrentWeather;
  daily: DailyForecast[];
}

// WMO weather interpretation codes -> label + emoji icon.
const WMO: Record<number, { label: string; day: string; night: string }> = {
  0: { label: "Clear", day: "☀️", night: "🌙" },
  1: { label: "Mostly clear", day: "🌤️", night: "🌙" },
  2: { label: "Partly cloudy", day: "⛅", night: "☁️" },
  3: { label: "Overcast", day: "☁️", night: "☁️" },
  45: { label: "Fog", day: "🌫️", night: "🌫️" },
  48: { label: "Rime fog", day: "🌫️", night: "🌫️" },
  51: { label: "Light drizzle", day: "🌦️", night: "🌧️" },
  53: { label: "Drizzle", day: "🌦️", night: "🌧️" },
  55: { label: "Heavy drizzle", day: "🌧️", night: "🌧️" },
  56: { label: "Freezing drizzle", day: "🌧️", night: "🌧️" },
  57: { label: "Freezing drizzle", day: "🌧️", night: "🌧️" },
  61: { label: "Light rain", day: "🌦️", night: "🌧️" },
  63: { label: "Rain", day: "🌧️", night: "🌧️" },
  65: { label: "Heavy rain", day: "🌧️", night: "🌧️" },
  66: { label: "Freezing rain", day: "🌧️", night: "🌧️" },
  67: { label: "Freezing rain", day: "🌧️", night: "🌧️" },
  71: { label: "Light snow", day: "🌨️", night: "🌨️" },
  73: { label: "Snow", day: "🌨️", night: "🌨️" },
  75: { label: "Heavy snow", day: "❄️", night: "❄️" },
  77: { label: "Snow grains", day: "🌨️", night: "🌨️" },
  80: { label: "Rain showers", day: "🌦️", night: "🌧️" },
  81: { label: "Rain showers", day: "🌧️", night: "🌧️" },
  82: { label: "Violent showers", day: "⛈️", night: "⛈️" },
  85: { label: "Snow showers", day: "🌨️", night: "🌨️" },
  86: { label: "Snow showers", day: "❄️", night: "❄️" },
  95: { label: "Thunderstorm", day: "⛈️", night: "⛈️" },
  96: { label: "Thunderstorm + hail", day: "⛈️", night: "⛈️" },
  99: { label: "Thunderstorm + hail", day: "⛈️", night: "⛈️" },
};

function describe(code: number, isDay: boolean) {
  const entry = WMO[code] ?? { label: "—", day: "❓", night: "❓" };
  return { description: entry.label, icon: isDay ? entry.day : entry.night };
}

/** Map a WMO code to one of the four CSS-drawn icon families. */
function iconType(code: number): IconType {
  if (code === 0) return "sun";
  if (code === 1 || code === 2) return "partly";
  if (code === 3 || code === 45 || code === 48) return "cloud";
  // Snow has no dedicated glyph in the design — use the neutral cloud.
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "cloud";
  return "rain"; // drizzle / rain / showers / thunderstorm
}

export async function getWeather(): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: String(cfg.latitude),
    longitude: String(cfg.longitude),
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    temperature_unit: cfg.temperatureUnit,
    wind_speed_unit: cfg.temperatureUnit === "fahrenheit" ? "mph" : "kmh",
    timezone: cfg.timezone,
    forecast_days: "6",
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    // Revalidate at most every 10 minutes at the fetch layer.
    next: { revalidate: 600 },
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo error: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();

  const c = data.current;
  const isDay = c.is_day === 1;
  const cur = describe(c.weather_code, isDay);

  const daily: DailyForecast[] = (data.daily?.time ?? []).map(
    (date: string, i: number) => {
      const d = describe(data.daily.weather_code[i], true);
      return {
        date,
        weekday: new Date(date + "T12:00:00").toLocaleDateString("en-US", {
          weekday: "short",
        }),
        high: Math.round(data.daily.temperature_2m_max[i]),
        low: Math.round(data.daily.temperature_2m_min[i]),
        weatherCode: data.daily.weather_code[i],
        description: d.description,
        icon: d.icon,
        iconType: iconType(data.daily.weather_code[i]),
        precipProbability: data.daily.precipitation_probability_max?.[i] ?? 0,
      };
    },
  );

  return {
    locationName: cfg.locationName,
    unit: cfg.temperatureUnit === "fahrenheit" ? "°F" : "°C",
    current: {
      temperature: Math.round(c.temperature_2m),
      apparentTemperature: Math.round(c.apparent_temperature),
      weatherCode: c.weather_code,
      description: cur.description,
      icon: cur.icon,
      iconType: iconType(c.weather_code),
      isDay,
      windSpeed: Math.round(c.wind_speed_10m),
      humidity: Math.round(c.relative_humidity_2m),
    },
    daily,
  };
}

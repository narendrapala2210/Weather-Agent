/**
 * Open-Meteo Weather Service
 * Completely free, open-source weather and geocoding API requiring no API keys.
 */

export interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  feature_code?: string;
  country_code?: string;
  country?: string;
  admin1?: string;
  admin2?: string;
  timezone?: string;
  population?: number;
}

export interface CurrentWeatherReport {
  location: string;
  coordinates: { latitude: number; longitude: number };
  timezone: string;
  units: {
    temperature: string;
    windSpeed: string;
    precipitation: string;
  };
  current: {
    time: string;
    temperature: number;
    apparentTemperature: number;
    relativeHumidity: number;
    isDay: boolean;
    weatherCode: number;
    conditionText: string;
    weatherEmoji: string;
    precipitation: number;
    windSpeed: number;
    windDirection: number;
    surfacePressure: number;
  };
}

export interface ForecastDayReport {
  date: string;
  weatherCode: number;
  conditionText: string;
  weatherEmoji: string;
  temperatureMax: number;
  temperatureMin: number;
  apparentTemperatureMax: number;
  apparentTemperatureMin: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  uvIndexMax: number;
  sunrise: string;
  sunset: string;
}

export interface WeatherForecastReport {
  location: string;
  coordinates: { latitude: number; longitude: number };
  timezone: string;
  units: {
    temperature: string;
    precipitation: string;
    windSpeed: string;
  };
  daily: ForecastDayReport[];
}

export interface AirQualityReport {
  location: string;
  coordinates: { latitude: number; longitude: number };
  timezone: string;
  current: {
    time: string;
    europeanAqi: number;
    usAqi: number;
    aqiCategory: string;
    pm2_5: number;
    pm10: number;
    ozone: number;
    nitrogenDioxide: number;
    sulphurDioxide: number;
    carbonMonoxide: number;
    uvIndex: number;
    healthRecommendation: string;
  };
}

/**
 * Maps WMO Weather Interpretation Codes to human readable descriptions and emojis.
 * @see https://open-meteo.com/en/docs
 */
export const decodeWmoWeatherCode = (code: number): { text: string; emoji: string } => {
  switch (code) {
    case 0:
      return { text: "Clear sky", emoji: "☀️" };
    case 1:
      return { text: "Mainly clear", emoji: "🌤️" };
    case 2:
      return { text: "Partly cloudy", emoji: "⛅" };
    case 3:
      return { text: "Overcast", emoji: "☁️" };
    case 45:
      return { text: "Fog", emoji: "🌫️" };
    case 48:
      return { text: "Depositing rime fog", emoji: "🌫️" };
    case 51:
      return { text: "Light drizzle", emoji: "🌦️" };
    case 53:
      return { text: "Moderate drizzle", emoji: "🌧️" };
    case 55:
      return { text: "Dense drizzle", emoji: "🌧️" };
    case 56:
    case 57:
      return { text: "Freezing drizzle", emoji: "🌨️" };
    case 61:
      return { text: "Slight rain", emoji: "🌦️" };
    case 62:
      return { text: "Moderate rain", emoji: "🌧️" };
    case 65:
      return { text: "Heavy rain", emoji: "🌧️" };
    case 66:
    case 67:
      return { text: "Freezing rain", emoji: "🌨️" };
    case 71:
      return { text: "Slight snow fall", emoji: "🌨️" };
    case 73:
      return { text: "Moderate snow fall", emoji: "❄️" };
    case 75:
      return { text: "Heavy snow fall", emoji: "❄️" };
    case 77:
      return { text: "Snow grains", emoji: "❄️" };
    case 80:
      return { text: "Slight rain showers", emoji: "🌦️" };
    case 81:
      return { text: "Moderate rain showers", emoji: "🌧️" };
    case 82:
      return { text: "Violent rain showers", emoji: "⛈️" };
    case 85:
      return { text: "Slight snow showers", emoji: "🌨️" };
    case 86:
      return { text: "Heavy snow showers", emoji: "❄️" };
    case 95:
      return { text: "Thunderstorm", emoji: "⛈️" };
    case 96:
    case 99:
      return { text: "Thunderstorm with hail", emoji: "⛈️" };
    default:
      return { text: "Unknown weather", emoji: "🌡️" };
  }
};

/**
 * Translates US AQI to qualitative category and actionable advice
 */
export const evaluateAqi = (usAqi: number): { category: string; advice: string } => {
  if (usAqi <= 50) {
    return {
      category: "Good (Green)",
      advice: "Air quality is satisfactory and poses little or no risk.",
    };
  } else if (usAqi <= 100) {
    return {
      category: "Moderate (Yellow)",
      advice: "Acceptable air quality; sensitive individuals may experience minor irritation.",
    };
  } else if (usAqi <= 150) {
    return {
      category: "Unhealthy for Sensitive Groups (Orange)",
      advice: "Members of sensitive groups (asthma, elderly, children) should reduce prolonged outdoor exertion.",
    };
  } else if (usAqi <= 200) {
    return {
      category: "Unhealthy (Red)",
      advice: "Everyone may begin to experience health effects; wear an N95 mask and limit outdoor activities.",
    };
  } else if (usAqi <= 300) {
    return {
      category: "Very Unhealthy (Purple)",
      advice: "Health alert: The risk of health effects is increased for everyone. Avoid outdoor exertion.",
    };
  } else {
    return {
      category: "Hazardous (Maroon)",
      advice: "Health warning of emergency conditions. Remain indoors with air purifiers active.",
    };
  }
};

export class OpenMeteoService {
  private static GEOCODING_BASE_URL = "https://geocoding-api.open-meteo.com/v1";
  private static FORECAST_BASE_URL = "https://api.open-meteo.com/v1";
  private static AIR_QUALITY_BASE_URL = "https://air-quality-api.open-meteo.com/v1";

  /**
   * Resilient fetch helper with retry on transient 503 / 429 errors
   */
  private static async fetchWithRetry(url: string, retries = 2, delayMs = 350): Promise<Response> {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await fetch(url, {
          headers: {
            "User-Agent": "WeatherAgent/1.0",
            Accept: "application/json",
          },
        });

        if (response.ok) {
          return response;
        }

        // Transient service unavailable or rate limit
        if ((response.status === 503 || response.status === 429) && attempt < retries) {
          await new Promise((res) => setTimeout(res, delayMs * (attempt + 1)));
          continue;
        }

        return response;
      } catch (err) {
        if (attempt < retries) {
          await new Promise((res) => setTimeout(res, delayMs * (attempt + 1)));
          continue;
        }
        throw err;
      }
    }
    throw new Error(`Failed to fetch '${url}' after ${retries} attempts.`);
  }

  /**
   * Search for geographical coordinates of a city or place
   */
  public static async searchLocation(query: string, count: number = 3): Promise<GeocodingResult[]> {
    const trimmed = query.trim();
    if (!trimmed) {
      throw new Error("Search location query must not be empty.");
    }

    const url = `${this.GEOCODING_BASE_URL}/search?name=${encodeURIComponent(trimmed)}&count=${count}&language=en&format=json`;
    const response = await this.fetchWithRetry(url);

    if (!response.ok) {
      throw new Error(`Open-Meteo Geocoding failed with status: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as { results?: GeocodingResult[] };
    return data.results || [];
  }

  /**
   * Get current real-time weather conditions
   */
  public static async getCurrentWeather(
    latitude: number,
    longitude: number,
    locationLabel: string = "Selected Location",
    units: "metric" | "imperial" = "metric"
  ): Promise<CurrentWeatherReport> {
    const tempUnitParam = units === "imperial" ? "&temperature_unit=fahrenheit" : "";
    const windUnitParam = units === "imperial" ? "&wind_speed_unit=mph" : "";
    const precipUnitParam = units === "imperial" ? "&precipitation_unit=inch" : "";

    const url = `${this.FORECAST_BASE_URL}/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure&timezone=auto${tempUnitParam}${windUnitParam}${precipUnitParam}`;
    const response = await this.fetchWithRetry(url);

    if (!response.ok) {
      throw new Error(`Open-Meteo Forecast API failed with status: ${response.status}`);
    }

    const data = await response.json();
    const current = data.current;
    const weatherInfo = decodeWmoWeatherCode(current.weather_code);

    return {
      location: locationLabel,
      coordinates: { latitude, longitude },
      timezone: data.timezone || "auto",
      units: {
        temperature: units === "imperial" ? "°F" : "°C",
        windSpeed: units === "imperial" ? "mph" : "km/h",
        precipitation: units === "imperial" ? "in" : "mm",
      },
      current: {
        time: current.time,
        temperature: current.temperature_2m,
        apparentTemperature: current.apparent_temperature,
        relativeHumidity: current.relative_humidity_2m,
        isDay: current.is_day === 1,
        weatherCode: current.weather_code,
        conditionText: weatherInfo.text,
        weatherEmoji: weatherInfo.emoji,
        precipitation: current.precipitation,
        windSpeed: current.wind_speed_10m,
        windDirection: current.wind_direction_10m,
        surfacePressure: current.surface_pressure,
      },
    };
  }

  /**
   * Get multi-day weather forecast
   */
  public static async getForecast(
    latitude: number,
    longitude: number,
    locationLabel: string = "Selected Location",
    days: number = 7,
    units: "metric" | "imperial" = "metric"
  ): Promise<WeatherForecastReport> {
    const safeDays = Math.min(Math.max(days, 1), 14);
    const tempUnitParam = units === "imperial" ? "&temperature_unit=fahrenheit" : "";
    const windUnitParam = units === "imperial" ? "&wind_speed_unit=mph" : "";
    const precipUnitParam = units === "imperial" ? "&precipitation_unit=inch" : "";

    const url = `${this.FORECAST_BASE_URL}/forecast?latitude=${latitude}&longitude=${longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max,sunrise,sunset&forecast_days=${safeDays}&timezone=auto${tempUnitParam}${windUnitParam}${precipUnitParam}`;
    const response = await this.fetchWithRetry(url);

    if (!response.ok) {
      throw new Error(`Open-Meteo Forecast API failed with status: ${response.status}`);
    }

    const data = await response.json();
    const daily = data.daily;
    const daysCount = daily.time.length;
    const dailyReports: ForecastDayReport[] = [];

    for (let i = 0; i < daysCount; i++) {
      const code = daily.weather_code[i];
      const weatherInfo = decodeWmoWeatherCode(code);

      dailyReports.push({
        date: daily.time[i],
        weatherCode: code,
        conditionText: weatherInfo.text,
        weatherEmoji: weatherInfo.emoji,
        temperatureMax: daily.temperature_2m_max[i],
        temperatureMin: daily.temperature_2m_min[i],
        apparentTemperatureMax: daily.apparent_temperature_max[i],
        apparentTemperatureMin: daily.apparent_temperature_min[i],
        precipitationSum: daily.precipitation_sum[i],
        precipitationProbabilityMax: daily.precipitation_probability_max?.[i] ?? 0,
        windSpeedMax: daily.wind_speed_10m_max[i],
        uvIndexMax: daily.uv_index_max[i],
        sunrise: daily.sunrise[i],
        sunset: daily.sunset[i],
      });
    }

    return {
      location: locationLabel,
      coordinates: { latitude, longitude },
      timezone: data.timezone || "auto",
      units: {
        temperature: units === "imperial" ? "°F" : "°C",
        precipitation: units === "imperial" ? "in" : "mm",
        windSpeed: units === "imperial" ? "mph" : "km/h",
      },
      daily: dailyReports,
    };
  }

  /**
   * Get real-time Air Quality metrics
   */
  public static async getAirQuality(
    latitude: number,
    longitude: number,
    locationLabel: string = "Selected Location"
  ): Promise<AirQualityReport> {
    const url = `${this.AIR_QUALITY_BASE_URL}/air-quality?latitude=${latitude}&longitude=${longitude}&current=european_aqi,us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,uv_index&timezone=auto`;
    const response = await this.fetchWithRetry(url);

    if (!response.ok) {
      throw new Error(`Open-Meteo Air Quality API failed with status: ${response.status}`);
    }

    const data = await response.json();
    const current = data.current;
    const usAqi = current.us_aqi ?? 0;
    const evalResult = evaluateAqi(usAqi);

    return {
      location: locationLabel,
      coordinates: { latitude, longitude },
      timezone: data.timezone || "auto",
      current: {
        time: current.time,
        europeanAqi: current.european_aqi ?? 0,
        usAqi,
        aqiCategory: evalResult.category,
        pm2_5: current.pm2_5 ?? 0,
        pm10: current.pm10 ?? 0,
        ozone: current.ozone ?? 0,
        nitrogenDioxide: current.nitrogen_dioxide ?? 0,
        sulphurDioxide: current.sulphur_dioxide ?? 0,
        carbonMonoxide: current.carbon_monoxide ?? 0,
        uvIndex: current.uv_index ?? 0,
        healthRecommendation: evalResult.advice,
      },
    };
  }
}

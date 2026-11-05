
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const message = document.getElementById("message");
const weatherCard = document.getElementById("weatherCard");
const forecastSection = document.getElementById("forecastSection");
const locationBtn = document.getElementById("locationBtn");

// WEATHER CONDITIONS
function getWeather(code) {
  const conditions = {
    0: ["Clear sky", "☀️", "sun"],
    1: ["Mainly clear", "🌤️", "sun"],
    2: ["Partly cloudy", "⛅", "cloud"],
    3: ["Overcast", "☁️", "cloud"],
    45: ["Foggy", "🌫️", "cloud"],
    48: ["Foggy", "🌫️", "cloud"],
    51: ["Light drizzle", "🌦️", "rain"],
    53: ["Drizzle", "🌦️", "rain"],
    55: ["Heavy drizzle", "🌧️", "rain"],
    56: ["Freezing drizzle", "🌧️", "rain"],
    57: ["Freezing drizzle", "🌧️", "rain"],
    61: ["Light rain", "🌦️", "rain"],
    63: ["Rain", "🌧️", "rain"],
    65: ["Heavy rain", "⛈️", "rain"],
    66: ["Freezing rain", "🌧️", "rain"],
    67: ["Freezing rain", "🌧️", "rain"],
    71: ["Light snow", "🌨️", "snow"],
    73: ["Snow", "❄️", "snow"],
    75: ["Heavy snow", "🌨️", "snow"],
    77: ["Snow grains", "❄️", "snow"],
    80: ["Rain showers", "🌦️", "rain"],
    81: ["Rain showers", "🌧️", "rain"],
    82: ["Heavy rain showers", "⛈️", "rain"],
    85: ["Snow showers", "🌨️", "snow"],
    86: ["Heavy snow showers", "❄️", "snow"],
    95: ["Thunderstorm", "⛈️", "rain"],
    96: ["Thunderstorm with hail", "⛈️", "rain"],
    99: ["Severe thunderstorm", "⛈️", "rain"]
  };

  return conditions[code] || ["Unknown", "🌡️", "cloud"];
}

// SEARCH CITY
searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();

  if (!city) {
    message.textContent = "Please enter a city name.";
    return;
  }

  try {
    setLoading(true);

    const url =
      "https://geocoding-api.open-meteo.com/v1/search?" +
      new URLSearchParams({
        name: city,
        count: 1,
        language: "en",
        format: "json"
      });

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("City search service is unavailable.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      throw new Error("City not found. Try another name.");
    }

    const place = data.results[0];

    const placeName = [place.name, place.admin1, place.country]
      .filter(Boolean)
      .join(", ");

    await getWeatherData(
      place.latitude,
      place.longitude,
      placeName
    );

  } catch (error) {
    showError(error.message);
  } finally {
    setLoading(false);
  }
});

// GET WEATHER DATA
async function getWeatherData(latitude, longitude, placeName) {
  message.textContent = "Getting weather information...";

  const params = new URLSearchParams({
    latitude: latitude,
    longitude: longitude,
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "wind_speed_10m",
      "weather_code"
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min"
    ].join(","),
    forecast_days: "7",
    timezone: "auto"
  });

  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?${params}`
  );

  if (!response.ok) {
    throw new Error("Unable to fetch weather. Please try again.");
  }

  const data = await response.json();

  if (!data.current || !data.daily) {
    throw new Error("Weather information is unavailable.");
  }

  displayWeather(data, placeName);
}

// DISPLAY CURRENT WEATHER
function displayWeather(data, placeName) {
  const current = data.current;

  const condition = getWeather(current.weather_code);

  document.getElementById("cityName").textContent = placeName;

  document.getElementById("todayDate").textContent =
    new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });

  document.getElementById("weatherIcon").textContent = condition[1];

  document.getElementById("temperature").textContent =
    Math.round(current.temperature_2m) + "°C";

  document.getElementById("description").textContent = condition[0];

  document.getElementById("humidity").textContent =
    current.relative_humidity_2m + "%";

  document.getElementById("wind").textContent =
    current.wind_speed_10m + " km/h";

  document.getElementById("feels").textContent =
    Math.round(current.apparent_temperature) + "°C";

  // CHANGE WEATHER CARD COLOR
  weatherCard.dataset.weather = condition[2];

  // DISPLAY FORECAST
  displayForecast(data.daily);

  weatherCard.hidden = false;
  forecastSection.hidden = false;

  message.textContent = "Weather updated successfully! ✨";
}

// DISPLAY 7-DAY FORECAST
function displayForecast(daily) {
  const forecast = document.getElementById("forecast");

  forecast.replaceChildren();

  daily.time.forEach((date, index) => {
    const condition = getWeather(daily.weather_code[index]);

    const dayName = new Date(date + "T12:00:00")
      .toLocaleDateString("en-IN", {
        weekday: "short"
      });

    const card = document.createElement("div");
    card.className = "forecast-day";

    const title = document.createElement("strong");
    title.textContent = dayName;

    const icon = document.createElement("div");
    icon.className = "icon";
    icon.textContent = condition[1];

    const description = document.createElement("small");
    description.textContent = condition[0];

    const temperature = document.createElement("p");
    temperature.textContent =
      Math.round(daily.temperature_2m_max[index]) +
      "° / " +
      Math.round(daily.temperature_2m_min[index]) +
      "°";

    card.append(title, icon, description, temperature);

    forecast.appendChild(card);
  });
}

// CURRENT LOCATION
locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    message.textContent = "Your browser does not support location.";
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        setLoading(true);

        const { latitude, longitude } = position.coords;

        await getWeatherData(
          latitude,
          longitude,
          "Your Current Location"
        );

      } catch (error) {
        showError(error.message);
      } finally {
        setLoading(false);
      }
    },

    (error) => {
      const messages = {
        1: "Please allow location access in your browser.",
        2: "Your location is unavailable.",
        3: "Location request timed out."
      };

      showError(messages[error.code] || "Unable to get your location.");
    },

    { enableHighAccuracy: false, timeout: 10000 }
  );
});

// LOADING AND ERROR HANDLING
function setLoading(loading) {
  const searchButton = searchForm.querySelector("button");

  searchButton.disabled = loading;
  locationBtn.disabled = loading;

  searchButton.textContent = loading ? "Searching..." : "🔍 Search";
}

function showError(text) {
  message.textContent = "⚠️ " + text;
}

// INITIAL WEATHER
getWeatherData(19.0760, 72.8777, "Mumbai, India")
  .catch(error => {
    showError(error.message);
  });

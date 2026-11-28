const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const REVERSE_URL = "https://api.bigdatacloud.net/data/reverse-geocode-client";

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const suggestions = document.getElementById("suggestions");
const locationButton = document.getElementById("locationButton");
const savedCities = document.getElementById("savedCities");
const message = document.getElementById("message");

const cityName = document.getElementById("cityName");
const dateText = document.getElementById("dateText");
const saveButton = document.getElementById("saveButton");
const saveIcon = document.getElementById("saveIcon");
const nowIcon = document.getElementById("nowIcon");
const nowTemp = document.getElementById("nowTemp");
const nowCondition = document.getElementById("nowCondition");
const feelsLike = document.getElementById("feelsLike");
const tempMax = document.getElementById("tempMax");
const tempMin = document.getElementById("tempMin");

const wearText = document.getElementById("wearText");
const umbrellaText = document.getElementById("umbrellaText");
const wearItems = document.getElementById("wearItems");

const airValue = document.getElementById("airValue");
const airLevel = document.getElementById("airLevel");
const airFill = document.getElementById("airFill");
const pm25 = document.getElementById("pm25");
const pm10 = document.getElementById("pm10");

const wind = document.getElementById("wind");
const humidity = document.getElementById("humidity");
const uv = document.getElementById("uv");
const sunrise = document.getElementById("sunrise");
const sunset = document.getElementById("sunset");

const hourlyList = document.getElementById("hourlyList");
const chart = document.getElementById("chart");
const celsiusButton = document.getElementById("celsiusButton");
const fahrenheitButton = document.getElementById("fahrenheitButton");
const dailyList = document.getElementById("dailyList");

const defaultCity = { name: "Bishkek", country: "Kyrgyzstan", latitude: 42.87, longitude: 74.59 };
let currentCity = JSON.parse(localStorage.getItem("lastCity")) || defaultCity;
let saved = JSON.parse(localStorage.getItem("savedCities")) || [];
let foundCities = [];
let searchTimer = null;
let unit = localStorage.getItem("unit") || "celsius";  

const weatherCodes = {
  0: ["Clear sky", "sun", "sunny"],
  1: ["Mainly clear", "partly-cloudy", "sunny"],
  2: ["Partly cloudy", "partly-cloudy", "cloudy"],
  3: ["Overcast", "cloud", "cloudy"],
  45: ["Fog", "fog", "cloudy"],
  48: ["Fog", "fog", "cloudy"],
  51: ["Light drizzle", "drizzle", "rainy"],
  53: ["Drizzle", "drizzle", "rainy"],
  55: ["Heavy drizzle", "drizzle", "rainy"],
  61: ["Light rain", "rain", "rainy"],
  63: ["Rain", "rain", "rainy"],
  65: ["Heavy rain", "rain", "rainy"],
  71: ["Light snow", "snow", "snowy"],
  73: ["Snow", "snow", "snowy"],
  75: ["Heavy snow", "snow", "snowy"],
  77: ["Snow grains", "snow", "snowy"],
  80: ["Rain showers", "rain", "rainy"],
  81: ["Rain showers", "rain", "rainy"],
  82: ["Heavy showers", "rain", "rainy"],
  85: ["Snow showers", "snow", "snowy"],
  86: ["Snow showers", "snow", "snowy"],
  95: ["Thunderstorm", "storm", "stormy"],
  96: ["Thunderstorm", "storm", "stormy"],
  99: ["Thunderstorm", "storm", "stormy"]
};

function getWeatherInfo(code, isDay) {
  const info = weatherCodes[code] || ["Unknown", "cloud", "cloudy"];
  let text = info[0];
  let icon = info[1];
  let theme = info[2];

  if (isDay === 0) {
    if (icon === "sun") icon = "moon";
    if (icon === "partly-cloudy") icon = "partly-cloudy-night";
    if (theme === "sunny" || theme === "cloudy") theme = "night";
  }
  return { text: text, icon: "img/" + icon + ".svg", theme: theme };
}


// Запрос к API: fetch → проверка ответа → JSON
async function getData(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Ошибка запроса");
  const data = await response.json();
  return data;
}

function showMessage(text) {
  message.textContent = text;
  message.hidden = false;
}

function hideMessage() {
  message.hidden = true;
}


// Загрузка погоды для города
async function loadWeather(city) {
  currentCity = city;
  localStorage.setItem("lastCity", JSON.stringify(city));
  hideMessage();
  cityName.textContent = city.name;
  dateText.textContent = "Loading…";
  updateSaveButton();

  const weatherLink = WEATHER_URL +
    "?latitude=" + city.latitude +
    "&longitude=" + city.longitude +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m" +
    "&hourly=temperature_2m,weather_code,precipitation_probability,is_day" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max" +
    "&temperature_unit=" + unit +
    "&timezone=auto";

  const airLink = AIR_URL +
    "?latitude=" + city.latitude +
    "&longitude=" + city.longitude +
    "&current=european_aqi,pm2_5,pm10";

  try {
    const weather = await getData(weatherLink);
    showCurrent(weather);
    showWear(weather);
    showHourly(weather);
    showDaily(weather);
  } catch (error) {
    console.error(error);
    showMessage("Could not load the weather. Check your internet connection and try again.");
    return;
  }

  // Качество воздуха — отдельный запрос
  try {
    const air = await getData(airLink);
    showAir(air);
  } catch (error) {
    console.error(error);
    airLevel.textContent = "No data";
  }
}


// Погода сейчас
function showCurrent(data) {
  const current = data.current;
  const daily = data.daily;
  const info = getWeatherInfo(current.weather_code, current.is_day);

  // Меняем цвет сайта по погоде
  document.body.className = "theme-" + info.theme;

  const date = new Date(current.time);
  dateText.textContent = date.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }) +
    " · " + current.time.slice(11, 16);

  nowIcon.src = info.icon;
  nowTemp.textContent = Math.round(current.temperature_2m);
  nowCondition.textContent = info.text;
  feelsLike.textContent = Math.round(current.apparent_temperature) + "°";
  tempMax.textContent = Math.round(daily.temperature_2m_max[0]) + "°";
  tempMin.textContent = Math.round(daily.temperature_2m_min[0]) + "°";

  wind.textContent = Math.round(current.wind_speed_10m) + " km/h";
  humidity.textContent = current.relative_humidity_2m + "%";
  uv.textContent = Math.round(daily.uv_index_max[0]);
  sunrise.textContent = daily.sunrise[0].slice(11, 16);
  sunset.textContent = daily.sunset[0].slice(11, 16);

  document.title = Math.round(current.temperature_2m) + "° " + currentCity.name + " — Dress for the Sky";
}


// Что надеть: советы по температуре, дождю, ветру и солнцу
function showWear(data) {
  let temp = data.current.apparent_temperature;
  // советы считаем в °C, поэтому °F переводим в °C
  if (unit === "fahrenheit") {
    temp = (temp - 32) * 5 / 9;
  }
  const rain = data.daily.precipitation_probability_max[0];
  const windSpeed = data.current.wind_speed_10m;
  const uvIndex = data.daily.uv_index_max[0];

  let text = "";
  let items = [];

  if (temp <= 0) {
    text = "It's freezing! Wear a warm coat, a scarf and winter boots.";
    items = [["coat", "Coat"], ["scarf", "Scarf"], ["boots", "Boots"]];
  } else if (temp <= 10) {
    text = "Cold day. A coat and a scarf will keep you warm.";
    items = [["coat", "Coat"], ["scarf", "Scarf"]];
  } else if (temp <= 18) {
    text = "Cool weather. Take a hoodie or a light jacket.";
    items = [["hoodie", "Hoodie"]];
  } else if (temp <= 25) {
    text = "Nice and warm. A T-shirt is perfect.";
    items = [["tshirt", "T-shirt"]];
  } else {
    text = "It's hot! Light clothes and a cap.";
    items = [["tshirt", "T-shirt"], ["cap", "Cap"]];
  }

  // Брать ли зонт?
  if (rain >= 50) {
    umbrellaText.textContent = "☂ Take an umbrella · rain " + rain + "%";
    umbrellaText.classList.add("yes");
    items.push(["umbrella", "Umbrella"]);
  } else {
    umbrellaText.textContent = "No umbrella needed · rain " + rain + "%";
    umbrellaText.classList.remove("yes");
  }
  if (uvIndex >= 6) {
    items.push(["sunglasses", "Glasses"]);
  }
  if (windSpeed >= 30) {
    text += " It's very windy.";
  }

  wearText.textContent = text;
  wearItems.innerHTML = "";

  for (let item of items) {
    const div = document.createElement("div");
    div.className = "wear-item";
    div.innerHTML = `<img src="img/${item[0]}.svg" alt=""><span>${item[1]}</span>`;
    wearItems.appendChild(div);
  }
}


// Качество воздуха (European AQI)
function showAir(data) {
  const aqi = Math.round(data.current.european_aqi);
  let level = "";
  let color = "";

  if (aqi <= 20) {
    level = "Good";
    color = "#4caf50";
  } else if (aqi <= 40) {
    level = "Fair";
    color = "#8bc34a";
  } else if (aqi <= 60) {
    level = "Moderate";
    color = "#ffc21a";
  } else if (aqi <= 80) {
    level = "Poor";
    color = "#ff7a59";
  } else {
    level = "Very poor";
    color = "#e53935";
  }

  airValue.textContent = aqi;
  airLevel.textContent = level;
  airFill.style.width = Math.min(aqi, 100) + "%";
  airFill.style.backgroundColor = color;
  pm25.textContent = Math.round(data.current.pm2_5);
  pm10.textContent = Math.round(data.current.pm10);
}

function showHourly(data) {
  const hourly = data.hourly;
  const nowHour = data.current.time.slice(0, 13);   // например "2026-11-28T14"

  // Ищем, с какого часа начать
  let start = 0;
  for (let i = 0; i < hourly.time.length; i++) {
    if (hourly.time[i].slice(0, 13) === nowHour) {
      start = i;
      break;
    }
  }

  hourlyList.innerHTML = "";

  for (let i = start; i < start + 24; i++) {
    const info = getWeatherInfo(hourly.weather_code[i], hourly.is_day[i]);
    const rain = hourly.precipitation_probability[i];

    const div = document.createElement("div");
    div.className = "hour";
    if (i === start) div.classList.add("now-hour");

    let time = hourly.time[i].slice(11, 16);
    if (i === start) time = "Now";

    div.innerHTML = `
      <span class="hour-time">${time}</span>
      <img src="${info.icon}" alt="${info.text}">
      <span class="hour-temp">${Math.round(hourly.temperature_2m[i])}°</span>
      <span class="hour-rain">${rain > 0 ? rain + "%" : ""}</span>
    `;
    hourlyList.appendChild(div);
  }

  drawChart(hourly.temperature_2m.slice(start, start + 24));
}

function drawChart(temps) {
  const step = 96;         
  const height = 90;
  const width = temps.length * step;
  const max = Math.max(...temps);
  const min = Math.min(...temps);
  const range = max - min || 1;   

  let points = "";
  let dots = "";

  for (let i = 0; i < temps.length; i++) {
    const x = i * step + 42;  
    const y = 15 + (max - temps[i]) / range * (height - 30);
    points += x + "," + y + " ";
    dots += `<circle cx="${x}" cy="${y}" r="5" />`;
  }

  chart.setAttribute("width", width);
  chart.setAttribute("height", height);
  chart.innerHTML = `<polyline points="${points}" />${dots}`;
}

function showDaily(data) {
  const daily = data.daily;
  dailyList.innerHTML = "";

  for (let i = 0; i < daily.time.length; i++) {
    const info = getWeatherInfo(daily.weather_code[i], 1);
    const rain = daily.precipitation_probability_max[i];

    let name = new Date(daily.time[i]).toLocaleDateString("en-US", { weekday: "long" });
    if (i === 0) name = "Today";

    const li = document.createElement("li");
    li.className = "day";
    li.innerHTML = `
      <span class="day-name">${name}</span>
      <img src="${info.icon}" alt="${info.text}">
      <span class="day-text">${info.text}</span>
      <span class="day-rain">${rain > 0 ? rain + "%" : ""}</span>
      <span class="day-temp"><span>${Math.round(daily.temperature_2m_min[i])}°</span> / ${Math.round(daily.temperature_2m_max[i])}°</span>
    `;
    dailyList.appendChild(li);
  }
}


// Поиск города с подсказками
async function searchCities(text) {
  try {
    const data = await getData(GEO_URL + "?name=" + text + "&count=5&language=en");
    foundCities = data.results || [];  
    showSuggestions();
  } catch (error) {
    console.error(error);
  }
}

function showSuggestions() {
  suggestions.innerHTML = "";

  if (foundCities.length === 0) {
    suggestions.innerHTML = "<li>No cities found</li>";
    suggestions.hidden = false;
    return;
  }

  for (let city of foundCities) {
    const li = document.createElement("li");
    li.innerHTML = `${city.name} <small>${city.admin1 || ""} ${city.country || ""}</small>`;

    li.addEventListener("click", function () {
      chooseCity(city);
    });
    suggestions.appendChild(li);
  }
  suggestions.hidden = false;
}

function chooseCity(city) {
  searchInput.value = "";
  suggestions.hidden = true;
  loadWeather({
    name: city.name,
    country: city.country,
    latitude: city.latitude,
    longitude: city.longitude
  });
}

function isSaved() {
  for (let city of saved) {
    if (city.name === currentCity.name) {
      return true;
    }
  }
  return false;
}

function updateSaveButton() {
  if (isSaved()) {
    saveIcon.src = "img/star-filled.svg";
  } else {
    saveIcon.src = "img/star.svg";
  }
}

function toggleSave() {
  if (isSaved()) {
    saved = saved.filter(function (city) {
      return city.name !== currentCity.name;
    });
  } else {
    saved.push(currentCity);
  }
  localStorage.setItem("savedCities", JSON.stringify(saved));
  updateSaveButton();
  showSavedCities();
}

function showSavedCities() {
  savedCities.innerHTML = "";

  for (let city of saved) {
    const chip = document.createElement("div");
    chip.className = "chip";

    const name = document.createElement("span");
    name.textContent = city.name;
    name.style.cursor = "pointer";
    name.addEventListener("click", function () {
      loadWeather(city);
    });

    const remove = document.createElement("button");
    remove.className = "chip-remove";
    remove.innerHTML = `<img src="img/close.svg" alt="Remove">`;
    remove.addEventListener("click", function () {
      saved = saved.filter(function (item) {
        return item.name !== city.name;
      });
      localStorage.setItem("savedCities", JSON.stringify(saved));
      showSavedCities();
      updateSaveButton();
    });

    chip.appendChild(name);
    chip.appendChild(remove);
    savedCities.appendChild(chip);
  }
}


// Геолокация
function useMyLocation() {
  if (!navigator.geolocation) {
    showMessage("Your browser does not support geolocation.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async function (position) {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      let name = "My location";

      try {
        const data = await getData(REVERSE_URL + "?latitude=" + lat + "&longitude=" + lon + "&localityLanguage=en");
        name = data.city || data.locality || name;
      } catch (error) {
        console.error(error);
      }

      loadWeather({ name: name, country: "", latitude: lat, longitude: lon });
    },
    function () {
      showMessage("Location access was denied.");
    }
  );
}


// События
searchInput.addEventListener("input", function () {
  const text = searchInput.value.trim();
  clearTimeout(searchTimer);

  if (text.length < 2) {
    suggestions.hidden = true;
    return;
  }

  // ждём 400 мс после последней буквы, чтобы не отправлять запрос на каждую букву
  searchTimer = setTimeout(function () {
    searchCities(text);
  }, 400);
});

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  if (foundCities.length > 0) {
    chooseCity(foundCities[0]);
  }
});

// Клик мимо поиска — прячем подсказки
document.addEventListener("click", function (event) {
  if (!searchForm.contains(event.target)) {
    suggestions.hidden = true;
  }
});

locationButton.addEventListener("click", useMyLocation);

// °C / °F
function setUnit(newUnit) {
  unit = newUnit;
  localStorage.setItem("unit", unit);
  celsiusButton.classList.toggle("active", unit === "celsius");
  fahrenheitButton.classList.toggle("active", unit === "fahrenheit");
  loadWeather(currentCity);
}

celsiusButton.addEventListener("click", function () {
  setUnit("celsius");
});
fahrenheitButton.addEventListener("click", function () {
  setUnit("fahrenheit");
});
saveButton.addEventListener("click", toggleSave);

celsiusButton.classList.toggle("active", unit === "celsius");
fahrenheitButton.classList.toggle("active", unit === "fahrenheit");
showSavedCities();
loadWeather(currentCity);

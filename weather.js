(function() {
    "use strict";

    // ---------- configuration ----------
    const API_KEY = 'YOUR_OPENWEATHER_API_KEY'; // Replace with your API key
    const BASE_URL = 'https://api.openweathermap.org/data/2.5';
    const UNITS = 'metric';

    // ---------- DOM refs ----------
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const suggestionsContainer = document.getElementById('suggestions');
    const locationBtn = document.getElementById('locationBtn');
    const weatherContent = document.getElementById('weatherContent');
    const loadingState = document.getElementById('loadingState');
    const errorState = document.getElementById('errorState');
    const errorMessage = document.getElementById('errorMessage');

    // display elements
    const cityName = document.querySelector('.city-name');
    const countryName = document.querySelector('.country-name');
    const tempDisplay = document.getElementById('tempDisplay');
    const conditionDisplay = document.getElementById('conditionDisplay');
    const weatherIcon = document.getElementById('weatherIcon');
    const feelsLike = document.getElementById('feelsLike');
    const humidity = document.getElementById('humidity');
    const windSpeed = document.getElementById('windSpeed');
    const visibility = document.getElementById('visibility');
    const pressure = document.getElementById('pressure');
    const uvIndex = document.getElementById('uvIndex');
    const forecastGrid = document.getElementById('forecastGrid');

    // cursor
    const dot = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    const themeToggle = document.getElementById('themeToggle');

    // ---------- theme ----------
    let currentTheme = localStorage.getItem('weather_theme') || 'dark';

    function setTheme(theme) {
        document.body.setAttribute('data-theme', theme);
        currentTheme = theme;
        localStorage.setItem('weather_theme', theme);
        const icon = themeToggle.querySelector('i');
        icon.className = theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    }

    themeToggle.addEventListener('click', () => {
        setTheme(currentTheme === 'dark' ? 'light' : 'dark');
    });

    setTheme(currentTheme);

    // ---------- cursor ----------
    let mouseX = 0,
        mouseY = 0;
    let ringX = 0,
        ringY = 0;

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        dot.style.left = mouseX + 'px';
        dot.style.top = mouseY + 'px';
    });

    function animateRing() {
        ringX += (mouseX - ringX) * 0.12;
        ringY += (mouseY - ringY) * 0.12;
        ring.style.left = ringX + 'px';
        ring.style.top = ringY + 'px';
        requestAnimationFrame(animateRing);
    }
    animateRing();

    document.querySelectorAll('button, input, .forecast-item, .detail-card').forEach(el => {
        el.addEventListener('mouseenter', () => {
            dot.classList.add('active');
            ring.classList.add('active');
        });
        el.addEventListener('mouseleave', () => {
            dot.classList.remove('active');
            ring.classList.remove('active');
        });
    });

    if ('ontouchstart' in window) {
        dot.style.display = 'none';
        ring.style.display = 'none';
        document.body.style.cursor = 'auto';
    }

    // ---------- API calls ----------
    async function fetchWeather(city) {
        try {
            showLoading(true);
            hideError();

            const response = await fetch(
                `${BASE_URL}/weather?q=${encodeURIComponent(city)}&units=${UNITS}&appid=${API_KEY}`
            );

            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error('City not found. Please check the spelling.');
                } else if (response.status === 401) {
                    throw new Error('Invalid API key. Please check your configuration.');
                } else {
                    throw new Error(`Error: ${response.status} - ${response.statusText}`);
                }
            }

            const data = await response.json();
            await fetchForecast(city);
            displayWeather(data);
            showContent(true);
        } catch (error) {
            showError(error.message);
        } finally {
            showLoading(false);
        }
    }

    async function fetchForecast(city) {
        try {
            const response = await fetch(
                `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&units=${UNITS}&appid=${API_KEY}&cnt=40`
            );

            if (!response.ok) {
                throw new Error('Forecast data unavailable');
            }

            const data = await response.json();
            displayForecast(data);
        } catch (error) {
            console.warn('Forecast error:', error.message);
            forecastGrid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);font-size:0.8rem;">Forecast unavailable</p>';
        }
    }

    async function fetchWeatherByCoords(lat, lon) {
        try {
            showLoading(true);
            hideError();

            const response = await fetch(
                `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=${UNITS}&appid=${API_KEY}`
            );

            if (!response.ok) {
                throw new Error('Unable to fetch weather for your location');
            }

            const data = await response.json();
            await fetchForecastByCoords(lat, lon);
            displayWeather(data);
            showContent(true);
        } catch (error) {
            showError(error.message);
        } finally {
            showLoading(false);
        }
    }

    async function fetchForecastByCoords(lat, lon) {
        try {
            const response = await fetch(
                `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=${UNITS}&appid=${API_KEY}&cnt=40`
            );

            if (!response.ok) {
                throw new Error('Forecast data unavailable');
            }

            const data = await response.json();
            displayForecast(data);
        } catch (error) {
            console.warn('Forecast error:', error.message);
            forecastGrid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);font-size:0.8rem;">Forecast unavailable</p>';
        }
    }

    // ---------- display functions ----------
    function displayWeather(data) {
        const weather = data.weather[0];
        const main = data.main;

        cityName.textContent = data.name;
        countryName.textContent = data.sys.country || '';
        tempDisplay.textContent = `${Math.round(main.temp)}°`;
        conditionDisplay.textContent = weather.description;

        // icon mapping
        const iconMap = {
            '01d': 'fa-sun',
            '01n': 'fa-moon',
            '02d': 'fa-cloud-sun',
            '02n': 'fa-cloud-moon',
            '03d': 'fa-cloud',
            '03n': 'fa-cloud',
            '04d': 'fa-cloud',
            '04n': 'fa-cloud',
            '09d': 'fa-cloud-rain',
            '09n': 'fa-cloud-rain',
            '10d': 'fa-cloud-sun-rain',
            '10n': 'fa-cloud-moon-rain',
            '11d': 'fa-bolt',
            '11n': 'fa-bolt',
            '13d': 'fa-snowflake',
            '13n': 'fa-snowflake',
            '50d': 'fa-smog',
            '50n': 'fa-smog'
        };

        const iconClass = iconMap[weather.icon] || 'fa-cloud';
        weatherIcon.innerHTML = `<i class="fas ${iconClass}"></i>`;

        // details
        feelsLike.textContent = `${Math.round(main.feels_like)}°`;
        humidity.textContent = `${main.humidity}%`;
        windSpeed.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
        visibility.textContent = data.visibility ? `${Math.round(data.visibility / 1000)} km` : '--';
        pressure.textContent = `${main.pressure} hPa`;

        // UV index (not available in free tier, using mock)
        uvIndex.textContent = '--';

        // store for suggestions
        if (data.name) {
            addToHistory(data.name);
        }
    }

    function displayForecast(data) {
        const forecastMap = new Map();
        const today = new Date().getDate();

        data.list.forEach(item => {
            const date = new Date(item.dt * 1000);
            const day = date.getDate();
            if (day !== today && !forecastMap.has(day)) {
                forecastMap.set(day, item);
            }
        });

        // Get next 5 days
        const forecastItems = Array.from(forecastMap.values()).slice(0, 5);

        if (forecastItems.length === 0) {
            forecastGrid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);font-size:0.8rem;">Forecast unavailable</p>';
            return;
        }

        forecastGrid.innerHTML = forecastItems.map(item => {
            const date = new Date(item.dt * 1000);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const iconMap = {
                '01d': 'fa-sun',
                '01n': 'fa-moon',
                '02d': 'fa-cloud-sun',
                '02n': 'fa-cloud-moon',
                '03d': 'fa-cloud',
                '03n': 'fa-cloud',
                '04d': 'fa-cloud',
                '04n': 'fa-cloud',
                '09d': 'fa-cloud-rain',
                '09n': 'fa-cloud-rain',
                '10d': 'fa-cloud-sun-rain',
                '10n': 'fa-cloud-moon-rain',
                '11d': 'fa-bolt',
                '11n': 'fa-bolt',
                '13d': 'fa-snowflake',
                '13n': 'fa-snowflake',
                '50d': 'fa-smog',
                '50n': 'fa-smog'
            };
            const iconClass = iconMap[item.weather[0].icon] || 'fa-cloud';

            return `
                <div class="forecast-item">
                    <div class="forecast-day">${dayName}</div>
                    <div class="forecast-icon"><i class="fas ${iconClass}"></i></div>
                    <div class="forecast-temp">
                        ${Math.round(item.main.temp_max)}°
                        <span class="forecast-temp-min">${Math.round(item.main.temp_min)}°</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    // ---------- UI state management ----------
    function showContent(show) {
        if (show) {
            weatherContent.classList.add('active');
            weatherContent.style.display = 'block';
            loadingState.classList.remove('active');
            loadingState.style.display = 'none';
            errorState.classList.remove('active');
            errorState.style.display = 'none';
        } else {
            weatherContent.classList.remove('active');
            weatherContent.style.display = 'none';
        }
    }

    function showLoading(show) {
        if (show) {
            loadingState.classList.add('active');
            loadingState.style.display = 'flex';
            weatherContent.style.display = 'none';
            errorState.style.display = 'none';
            errorState.classList.remove('active');
        } else {
            loadingState.classList.remove('active');
            loadingState.style.display = 'none';
        }
    }

    function showError(message) {
        errorMessage.textContent = message || 'Something went wrong. Please try again.';
        errorState.classList.add('active');
        errorState.style.display = 'flex';
        weatherContent.style.display = 'none';
        loadingState.style.display = 'none';
    }

    function hideError() {
        errorState.classList.remove('active');
        errorState.style.display = 'none';
    }

    // ---------- search history ----------
    let searchHistory = [];

    function addToHistory(city) {
        searchHistory = searchHistory.filter(c => c.toLowerCase() !== city.toLowerCase());
        searchHistory.unshift(city);
        if (searchHistory.length > 5) searchHistory.pop();
        localStorage.setItem('weather_history', JSON.stringify(searchHistory));
    }

    function loadHistory() {
        try {
            const stored = localStorage.getItem('weather_history');
            if (stored) {
                searchHistory = JSON.parse(stored);
            }
        } catch (_) {
            searchHistory = [];
        }
    }

    // ---------- suggestions ----------
    async function getSuggestions(query) {
        if (!query || query.length < 2) {
            suggestionsContainer.classList.remove('active');
            return;
        }

        try {
            const response = await fetch(
                `${BASE_URL}/find?q=${encodeURIComponent(query)}&type=like&sort=population&cnt=5&appid=${API_KEY}`
            );

            if (!response.ok) {
                // fallback to history
                showHistorySuggestions(query);
                return;
            }

            const data = await response.json();
            if (data.list && data.list.length > 0) {
                suggestionsContainer.innerHTML = data.list.map(city => `
                    <div class="suggestion-item" data-city="${city.name}">
                        <i class="fas fa-city"></i>
                        <span>${city.name}, ${city.sys.country || ''}</span>
                    </div>
                `).join('');

                suggestionsContainer.classList.add('active');
                document.querySelectorAll('.suggestion-item').forEach(el => {
                    el.addEventListener('click', () => {
                        const city = el.dataset.city;
                        if (city) {
                            searchInput.value = city;
                            suggestionsContainer.classList.remove('active');
                            fetchWeather(city);
                        }
                    });
                });
            } else {
                showHistorySuggestions(query);
            }
        } catch (_) {
            showHistorySuggestions(query);
        }
    }

    function showHistorySuggestions(query) {
        const filtered = searchHistory.filter(c =>
            c.toLowerCase().includes(query.toLowerCase())
        );

        if (filtered.length > 0) {
            suggestionsContainer.innerHTML = filtered.map(city => `
                <div class="suggestion-item" data-city="${city}">
                    <i class="fas fa-history"></i>
                    <span>${city}</span>
                </div>
            `).join('');

            suggestionsContainer.classList.add('active');
            document.querySelectorAll('.suggestion-item').forEach(el => {
                el.addEventListener('click', () => {
                    const city = el.dataset.city;
                    if (city) {
                        searchInput.value = city;
                        suggestionsContainer.classList.remove('active');
                        fetchWeather(city);
                    }
                });
            });
        } else {
            suggestionsContainer.classList.remove('active');
        }
    }

    // ---------- event listeners ----------
    searchBtn.addEventListener('click', () => {
        const city = searchInput.value.trim();
        if (city) {
            suggestionsContainer.classList.remove('active');
            fetchWeather(city);
        }
    });

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const city = searchInput.value.trim();
            if (city) {
                suggestionsContainer.classList.remove('active');
                fetchWeather(city);
            }
        }
    });

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (query.length >= 2) {
            getSuggestions(query);
        } else {
            suggestionsContainer.classList.remove('active');
        }
    });

    searchInput.addEventListener('blur', () => {
        setTimeout(() => {
            suggestionsContainer.classList.remove('active');
        }, 200);
    });

    // location button
    locationBtn.addEventListener('click', () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    fetchWeatherByCoords(latitude, longitude);
                },
                (error) => {
                    showError('Unable to access location. Please search for a city.');
                    console.warn('Geolocation error:', error.message);
                }
            );
        } else {
            showError('Geolocation is not supported by your browser.');
        }
    });

    // ---------- init ----------
    loadHistory();

    // default city
    const defaultCity = searchHistory[0] || 'London';
    fetchWeather(defaultCity);

    // update display on resize
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            // nothing needed, but keep for future
        }, 100);
    });

    console.log('✦ AETHER · weather app with API integration');
})();
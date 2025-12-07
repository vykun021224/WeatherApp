document.addEventListener("DOMContentLoaded", function () {
    console.log("home.js loaded");

    const form = document.getElementById("weather-search-form");
    const input = document.getElementById("search-query");
    const homeContent = document.getElementById("home-content");
    const favoriteBtn = document.getElementById("btn-add-favorite");

    // container hiển thị các chip địa điểm yêu thích
    const favoriteChipsContainer = document.getElementById("favorite-chips");

    let currentWeatherData = null; // data city hiện tại
    // ==== CLICK VÀO CHIP ĐỊA ĐIỂM YÊU THÍCH -> TÌM KIẾM LẠI ====
    const favoriteChipList = document.getElementById("favorite-chip-list");

    if (favoriteChipList) {
        favoriteChipList.addEventListener("click", function (e) {
            const chip = e.target.closest(".favorite-chip");
            if (!chip) return;

            const city = chip.dataset.city;
            if (!city) return;

            // Gán vào ô search và submit form
            input.value = city;

            const fakeEvent = new Event("submit");
            form.dispatchEvent(fakeEvent);
        });
    }

    if (!form || !input) {
        console.warn("Không tìm thấy form hoặc ô nhập tìm kiếm.");
        return;
    }

    // Helper: set text nếu element tồn tại
    function setText(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    }

    const API_KEY = "f0a15f16bcddaf8342f68fe29f553dd1";

    // ================== HÀM GỌI API THEO TÊN THÀNH PHỐ ==================
    async function loadWeatherByCity(query) {
        if (!query) {
            alert("Vui lòng nhập tên thành phố");
            return;
        }

        const currentUrl =
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(query)}&appid=${API_KEY}&units=metric&lang=vi`;
        const forecastUrl =
            `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(query)}&appid=${API_KEY}&units=metric&lang=vi`;

        try {
            const [resCurrent, resForecast] = await Promise.all([
                fetch(currentUrl),
                fetch(forecastUrl)
            ]);

            if (!resCurrent.ok) {
                const err = await resCurrent.json().catch(() => null);
                throw new Error(err?.message || "Không tìm thấy địa điểm này");
            }

            const currentData = await resCurrent.json();
            const forecastData = resForecast.ok ? await resForecast.json() : null;

            // Lưu city hiện tại để dùng cho favorite
            currentWeatherData = currentData;

            // Render UI
            renderCurrent(currentData);
            renderForecast(forecastData);

            // Hiện card thời tiết + forecast
            if (homeContent) {
                homeContent.classList.remove("home-content--hidden");
            }

            // Cập nhật nút yêu thích theo DB
            await syncFavoriteButton();
        } catch (err) {
            console.error(err);
            alert(err.message || "Có lỗi khi gọi API thời tiết.");
        }
    }

    // ================== HÀM ĐỒNG BỘ NÚT YÊU THÍCH VỚI DB ==================
    async function syncFavoriteButton() {
        if (!favoriteBtn || !currentWeatherData) return;

        try {
            const res = await fetch("/Home/CheckFavoriteLocation", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: currentWeatherData.name,
                    lat: currentWeatherData.coord.lat,
                    lon: currentWeatherData.coord.lon
                })
            });

            if (!res.ok) {
                console.warn("Không kiểm tra được trạng thái favorite.");
                return;
            }

            const data = await res.json();

            if (data.isFavorite) {
                favoriteBtn.classList.add("is-favorited");
                favoriteBtn.textContent = "Đã yêu thích";
            } else {
                favoriteBtn.classList.remove("is-favorited");
                favoriteBtn.textContent = "+ Thêm vào yêu thích";
            }

            favoriteBtn.disabled = false;
        } catch (err) {
            console.error("Lỗi syncFavoriteButton:", err);
        }
    }

    // ================== XỬ LÝ TÌM KIẾM (SUBMIT FORM) ==================
    form.addEventListener("submit", function (e) {
        e.preventDefault();
        const query = input.value.trim();
        loadWeatherByCity(query);
    });

    // ===============  NÚT "THÊM VÀO YÊU THÍCH" (TOGGLE)  ===============
    if (favoriteBtn) {
        favoriteBtn.addEventListener("click", async function () {
            if (!currentWeatherData) return;

            try {
                const res = await fetch("/Home/ToggleFavoriteLocation", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: currentWeatherData.name,
                        lat: currentWeatherData.coord.lat,
                        lon: currentWeatherData.coord.lon
                    })
                });

                // Nếu chưa đăng nhập: backend trả 401 -> chuyển sang trang đăng nhập
                if (res.status === 401) {
                    alert("Vui lòng đăng nhập để lưu địa điểm yêu thích.");
                    window.location.href = "/Login/Index";
                    return;
                }

                if (!res.ok) {
                    alert("Không thể lưu trạng thái yêu thích.");
                    return;
                }

                const result = await res.json();

                if (result.isFavorite) {
                    favoriteBtn.classList.add("is-favorited");
                    favoriteBtn.textContent = "Đã yêu thích";
                } else {
                    favoriteBtn.classList.remove("is-favorited");
                    favoriteBtn.textContent = "+ Thêm vào yêu thích";
                }

                // (option) reload lại để list chip yêu thích cập nhật
                // location.reload();

            } catch (err) {
                console.error(err);
                alert("Có lỗi khi gọi API yêu thích.");
            }
        });
    }

    // ================== GẮN SỰ KIỆN CHO CÁC CHIP YÊU THÍCH ==================
    function attachFavoriteChipEvents() {
        if (!favoriteChipsContainer) return;

        const chips = favoriteChipsContainer.querySelectorAll(".favorite-chip");
        chips.forEach(chip => {
            chip.addEventListener("click", function () {
                const cityName = chip.dataset.name;
                if (!cityName) return;

                // Điền city vào ô tìm kiếm và load thời tiết
                input.value = cityName;
                loadWeatherByCity(cityName);
            });
        });
    }

    attachFavoriteChipEvents();

    // ================== HIỂN THỊ THỜI TIẾT HIỆN TẠI ==================
    function renderCurrent(data) {
        const country = data.sys && data.sys.country ? ` (${data.sys.country})` : "";
        setText("current-city-name", data.name + country);

        const weather = (data.weather && data.weather[0]) || {};
        setText("current-weather-desc", weather.description || "");

        setText("current-temp-value", Math.round(data.main.temp) + "°C");
        setText("current-temp-detail", Math.round(data.main.feels_like) + "°C");
        setText("current-humidity", data.main.humidity + " %");
        setText("current-wind", data.wind.speed + " m/s");

        const dt = new Date(data.dt * 1000);
        const timeStr = dt.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
        const dateStr = dt.toLocaleDateString("vi-VN");
        setText("current-updated-at", `${timeStr} ${dateStr}`);

        const iconEl = document.getElementById("current-weather-icon");
        if (iconEl && weather.icon) {
            iconEl.innerHTML = `
                <img src="https://openweathermap.org/img/wn/${weather.icon}@2x.png"
                     alt="${weather.description || ""}">
            `;
        }
    }

    // Chọn class icon dựa trên kiểu thời tiết (Clouds, Rain, Clear, Snow...)
    function getForecastIconClass(main) {
        const m = (main || "").toLowerCase();
        if (m.includes("rain") || m.includes("storm")) return "icon-rainy";
        if (m.includes("snow")) return "icon-snow";
        if (m.includes("cloud")) return "icon-cloudy";
        return "icon-clear";
    }

    // ================== HIỂN THỊ DỰ BÁO 5 NGÀY (TIMELINE NGANG) ==================
    function renderForecast(data) {
        const container = document.getElementById("forecast5-list");
        if (!container || !data || !Array.isArray(data.list)) return;

        container.innerHTML = "";

        // Mỗi 8 điểm (3h x 8 = 24h) -> đại diện 1 ngày
        const byDay = [];
        for (let i = 0; i < data.list.length; i += 8) {
            byDay.push(data.list[i]);
        }
        const days = byDay.slice(0, 5);

        if (days.length === 0) {
            const div = document.createElement("div");
            div.className = "forecast5-empty";
            div.textContent = "Chưa có dữ liệu dự báo.";
            container.appendChild(div);
            return;
        }

        days.forEach((item) => {
            const d = new Date(item.dt * 1000);
            const dayName = d.toLocaleDateString("vi-VN", { weekday: "short" }); // TH 2, TH 3...
            const dateLabel = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });

            const temp = Math.round(item.main.temp);
            const tempMin = item.main.temp_min != null ? Math.round(item.main.temp_min) : temp;
            const tempMax = item.main.temp_max != null ? Math.round(item.main.temp_max) : temp;
            const feelsLike = item.main.feels_like != null ? Math.round(item.main.feels_like) : temp;

            const w = (item.weather && item.weather[0]) || {};
            const iconClass = getForecastIconClass(w.main || "");
            const description = (w.description || "").charAt(0).toUpperCase() + (w.description || "").slice(1);

            const popPercent = item.pop != null ? Math.round(item.pop * 100) : 0;
            const humidity = item.main.humidity != null ? item.main.humidity : "--";
            const windSpeed = item.wind && item.wind.speed != null ? item.wind.speed : null;

            const card = document.createElement("div");
            card.className = "forecast-day-card";

            card.innerHTML = `
            <div class="forecast-day-header">
                <div class="day-name">${dayName.toUpperCase()}</div>
                <div class="day-date">${dateLabel}</div>
            </div>

            <div class="forecast-main">
                <div class="icon-temp">
                    <span class="forecast5-main-icon ${iconClass}"></span>
                    <div class="temp-now">
                        ${tempMax}°
                    </div>
                </div>

                <div class="temp-range">
                    ${tempMin}° / ${tempMax}°
                </div>
                <div class="forecast-desc">
                    ${description || ""}
                </div>
            </div>

            <div class="forecast-extra">
                <div class="extra-row">
                    <span>Mưa</span>
                    <span>${popPercent}%</span>
                </div>
                <div class="extra-row">
                    <span>Độ ẩm</span>
                    <span>${humidity}%</span>
                </div>
                <div class="extra-row">
                    <span>Gió</span>
                    <span>${windSpeed != null ? windSpeed.toFixed(1) : "--"} m/s</span>
                </div>
                <div class="extra-row">
                    <span>Cảm giác</span>
                    <span>${feelsLike}°</span>
                </div>
            </div>
        `;

            container.appendChild(card);
        });
    }

    // ================== TỰ ĐỘNG LOAD TP. HỒ CHÍ MINH KHI VÀO TRANG ==================
    (function autoLoadDefaultCity() {
        const defaultCity = "Ho Chi Minh";
        input.value = defaultCity;
        loadWeatherByCity(defaultCity);
    })();
});
// ====== CLICK ĐỊA ĐIỂM YÊU THÍCH (CHIP) ĐỂ TÌM KIẾM LẠI ======
(function () {
    function initFavoriteChips() {
        const form = document.getElementById("weather-search-form");
        const input = document.getElementById("search-query");
        const chipsContainer = document.querySelector(".favorites-chips");

        if (!form || !input || !chipsContainer) {
            return; // thiếu phần nào thì thôi, khỏi xử lý
        }

        // Dùng event delegation trên cả khối .favorites-chips
        chipsContainer.addEventListener("click", function (e) {
            const chip = e.target.closest(".chip-favorite");
            if (!chip) return;

            // Lấy tên city
            const cityName = chip.dataset.name || chip.textContent.trim();
            if (!cityName) return;

            // Gán vào ô input
            input.value = cityName;

            // Giả lập submit form để dùng lại toàn bộ logic search đang có
            form.dispatchEvent(
                new Event("submit", {
                    bubbles: true,
                    cancelable: true
                })
            );
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initFavoriteChips);
    } else {
        initFavoriteChips();
    }
})();
// ========== LỊCH SỬ TÌM KIẾM ==========
(function () {
    const STORAGE_KEY = "weather_search_history";
    const MAX_HISTORY = 8;

    function loadHistory() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const arr = JSON.parse(raw);
            if (!Array.isArray(arr)) return [];
            return arr;
        } catch {
            return [];
        }
    }

    function saveHistory(list) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    function addToHistory(city) {
        let list = loadHistory();

        // Xóa nếu đã tồn tại để đưa lên đầu
        list = list.filter((x) => x.toLowerCase() !== city.toLowerCase());

        // Thêm lên đầu
        list.unshift(city);

        // Giới hạn số lượng
        if (list.length > MAX_HISTORY) {
            list = list.slice(0, MAX_HISTORY);
        }

        saveHistory(list);
    }

    function renderHistory() {
        const container = document.getElementById("search-history");
        if (!container) return;

        const list = loadHistory();
        container.innerHTML = "";

        if (!list.length) {
            const span = document.createElement("span");
            span.className = "empty-note";
            span.textContent = "Chưa có lịch sử tìm kiếm.";
            container.appendChild(span);
            return;
        }

        list.forEach((city) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "chip chip-history";
            btn.textContent = city;
            btn.dataset.city = city;
            container.appendChild(btn);
        });
    }

    function clearHistory() {
        localStorage.removeItem(STORAGE_KEY);
        renderHistory();
    }

    function initSearchHistory() {
        const form = document.getElementById("weather-search-form");
        const input = document.getElementById("search-query");
        const historyContainer = document.getElementById("search-history");
        const clearBtn = document.getElementById("btn-clear-history");

        if (!form || !input || !historyContainer) return;

        // Khi submit form → lưu vào lịch sử
        form.addEventListener("submit", function () {
            const city = input.value.trim();
            if (!city) return;
            addToHistory(city);
            renderHistory();
        });

        // Click vào chip lịch sử → gán lại input + submit
        historyContainer.addEventListener("click", function (e) {
            const btn = e.target.closest(".chip-history");
            if (!btn) return;

            const city = btn.dataset.city || btn.textContent.trim();
            if (!city) return;

            input.value = city;

            form.dispatchEvent(
                new Event("submit", {
                    bubbles: true,
                    cancelable: true
                })
            );
        });

        // Nút xóa lịch sử
        if (clearBtn) {
            clearBtn.addEventListener("click", function () {
                if (confirm("Bạn có chắc muốn xóa toàn bộ lịch sử tìm kiếm?")) {
                    clearHistory();
                }
            });
        }

        // Render lần đầu khi load trang
        renderHistory();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initSearchHistory);
    } else {
        initSearchHistory();
    }
})();

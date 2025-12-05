document.addEventListener("DOMContentLoaded", function () {
    console.log("home.js loaded");

    const form = document.getElementById("weather-search-form");
    const input = document.getElementById("search-query");
    const homeContent = document.getElementById("home-content");
    const favoriteBtn = document.getElementById("btn-add-favorite");

    let currentWeatherData = null; // data city hiện tại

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

    // ================== HÀM ĐỒNG BỘ NÚT YÊU THÍCH VỚI DB ==================
    async function syncFavoriteButton() {
        if (!favoriteBtn || !currentWeatherData) return;

        try {
            // Gửi lên server hỏi: city hiện tại có đang favorite không?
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

    // ================== XỬ LÝ TÌM KIẾM ==================
    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        const query = input.value.trim();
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

            // Cập nhật nút yêu thích theo DB (không reset cứng nữa)
            await syncFavoriteButton();
        } catch (err) {
            console.error(err);
            alert(err.message || "Có lỗi khi gọi API thời tiết.");
        }
    });

    // ===============  NÚT "THÊM VÀO YÊU THÍCH" (TOGGLE)  ===============
    if (favoriteBtn) {
        favoriteBtn.addEventListener("click", async function () {
            // Nếu chưa có data thời tiết hiện tại thì thôi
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

                if (!res.ok) {
                    alert("Không thể lưu trạng thái yêu thích.");
                    return;
                }

                const result = await res.json();

                // Cập nhật lại giao diện theo kết quả server trả về
                if (result.isFavorite) {
                    favoriteBtn.classList.add("is-favorited");
                    favoriteBtn.textContent = "Đã yêu thích";
                } else {
                    favoriteBtn.classList.remove("is-favorited");
                    favoriteBtn.textContent = "+ Thêm vào yêu thích";
                }
            } catch (err) {
                console.error(err);
                alert("Có lỗi khi gọi API yêu thích.");
            }
        });
    }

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

    // ================== HIỂN THỊ DỰ BÁO 5 NGÀY ==================
    function renderForecast(data) {
        const container = document.getElementById("forecast5-list");
        if (!container || !data || !Array.isArray(data.list)) return;

        container.innerHTML = "";

        // Lấy khoảng 5 ngày: mỗi 8 bản ghi ~ 24h, lấy 5 ngày đầu
        const byDay = [];
        for (let i = 0; i < data.list.length; i += 8) {
            byDay.push(data.list[i]);
        }
        const days = byDay.slice(0, 5);

        if (days.length === 0) {
            container.innerHTML = '<div class="forecast5-empty">Chưa có dữ liệu dự báo.</div>';
            return;
        }

        days.forEach(item => {
            const d = new Date(item.dt * 1000);
            const dayName = d.toLocaleDateString("vi-VN", { weekday: "short" });
            const dateLabel = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });

            const temp = Math.round(item.main.temp);
            const tempMin = item.main.temp_min ? Math.round(item.main.temp_min) : temp;
            const tempMax = item.main.temp_max ? Math.round(item.main.temp_max) : temp;

            const w = (item.weather && item.weather[0]) || {};
            const iconClass = getForecastIconClass(w.main || "");

            // Xác suất mưa & độ ẩm (giống cột bên phải trong hình bạn gửi)
            const popPercent = item.pop ? Math.round(item.pop * 100) : 0;
            const humidity = item.main.humidity;

            const div = document.createElement("div");
            div.className = "forecast5-item";
            div.innerHTML = `
            <div class="forecast5-day">
                <div class="forecast5-day-name">${dayName.toUpperCase()}</div>
                <div class="forecast5-day-date">${dateLabel}</div>
            </div>

            <div class="forecast5-center">
                <span class="forecast5-main-icon ${iconClass}"></span>
                <div class="forecast5-temp">
                    <span class="temp-max">${tempMax}°</span>
                    <span class="temp-min">${tempMin}°</span>
                </div>
            </div>

            <div class="forecast5-right">
                <div class="forecast5-extra">
                    <div class="extra-item">
                        <span class="extra-icon extra-icon--rain"></span>
                        <span>${popPercent}%</span>
                    </div>
                    <div class="extra-item">
                        <span class="extra-icon extra-icon--humidity"></span>
                        <span>${humidity}%</span>
                    </div>
                </div>
            </div>
        `;
            container.appendChild(div);
        });
    }
});

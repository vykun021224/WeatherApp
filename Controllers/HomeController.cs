using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Http;
using System;
using System.Linq;
using System.Threading.Tasks;
using System.Collections.Generic;
using WeatherApp.Data;
using WeatherApp.Models;

namespace WeatherApp.Controllers
{
    public class HomeController : Controller
    {
        private readonly WeatherDbContext _context;

        // City mặc định khi mới vào trang
        private const string DefaultCity = "Ho Chi Minh";

        public HomeController(WeatherDbContext context)
        {
            _context = context;
        }

        // ================== TRANG CHỦ ==================
        // Cho phép vào mà không cần đăng nhập
        [HttpGet]
        public async Task<IActionResult> Index()
        {
            // City mặc định cho ô tìm kiếm
            ViewBag.DefaultCity = DefaultCity;

            var email = HttpContext.Session.GetString("UserEmail");

            // ===== CHƯA ĐĂNG NHẬP =====
            if (string.IsNullOrEmpty(email))
            {
                ViewBag.IsLoggedIn = false;
                ViewBag.UserEmail = null;
                ViewBag.FullName = null;
                ViewBag.SearchHistory = new List<string>();
                ViewBag.Favorites = new List<FavoriteLocation>();
                return View();
            }

            // ===== ĐÃ ĐĂNG NHẬP =====
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user == null)
            {
                // Session lỗi -> xem như khách
                HttpContext.Session.Clear();

                ViewBag.IsLoggedIn = false;
                ViewBag.UserEmail = null;
                ViewBag.FullName = null;
                ViewBag.SearchHistory = new List<string>();
                ViewBag.Favorites = new List<FavoriteLocation>();
                return View();
            }

            ViewBag.IsLoggedIn = true;
            ViewBag.UserEmail = email;
            ViewBag.FullName = string.IsNullOrWhiteSpace(user.FullName) ? email : user.FullName;
            ViewBag.DefaultCity = DefaultCity;

            // Lấy 5 lịch sử tìm kiếm gần nhất của user
            ViewBag.SearchHistory = await _context.SearchHistory
                .Where(h => h.UserId == user.Id)
                .OrderByDescending(h => h.CreatedAt)
                .Select(h => h.Query)
                .Distinct()
                .Take(5)
                .ToListAsync();

            // Lấy 5 địa điểm yêu thích gần nhất
            ViewBag.Favorites = await _context.FavoriteLocations
                .Where(f => f.UserId == user.Id)
                .OrderByDescending(f => f.CreatedAt)
                .Take(5)
                .ToListAsync();

            return View();
        }

        // ================== HỖ TRỢ LẤY USER HIỆN TẠI ==================
        private async Task<User?> GetCurrentUserAsync()
        {
            var email = HttpContext.Session.GetString("UserEmail");
            if (string.IsNullOrEmpty(email))
                return null;

            return await _context.Users
                .FirstOrDefaultAsync(u => u.Email == email);
        }

        // ================== LỊCH SỬ TÌM KIẾM ==================
        public class AddSearchHistoryRequest
        {
            public string Query { get; set; } = "";
        }

        [HttpPost]
        public async Task<IActionResult> AddSearchHistory([FromBody] AddSearchHistoryRequest model)
        {
            if (model == null || string.IsNullOrWhiteSpace(model.Query))
                return BadRequest();

            var user = await GetCurrentUserAsync();
            if (user == null) return Unauthorized();   // Chưa đăng nhập thì không lưu

            var history = new SearchHistory
            {
                UserId = user.Id,
                Query = model.Query.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            _context.SearchHistory.Add(history);
            await _context.SaveChangesAsync();

            return Ok();
        }

        // ================== YÊU THÍCH: THÊM / XOÁ (TOGGLE) ==================
        public class ToggleFavoriteRequest
        {
            public string Name { get; set; } = "";
            public decimal Lat { get; set; }
            public decimal Lon { get; set; }
        }

        /// <summary>
        /// Bấm nút yêu thích:
        /// - Nếu CHƯA có trong favorite => thêm mới, trả về isFavorite = true
        /// - Nếu ĐÃ có trong favorite   => xoá,     trả về isFavorite = false
        /// </summary>
        [HttpPost]
        public async Task<IActionResult> ToggleFavoriteLocation([FromBody] ToggleFavoriteRequest model)
        {
            var user = await GetCurrentUserAsync();
            if (user == null)
            {
                // Chưa đăng nhập => không cho thao tác
                return Unauthorized(new { isFavorite = false });
            }

            // Kiểm tra xem địa điểm này đã nằm trong favorite chưa
            var existing = await _context.FavoriteLocations
                .FirstOrDefaultAsync(f =>
                    f.UserId == user.Id &&
                    f.Name == model.Name &&
                    f.Lat == model.Lat &&
                    f.Lon == model.Lon);

            if (existing != null)
            {
                // Đã có -> xoá khỏi danh sách yêu thích
                _context.FavoriteLocations.Remove(existing);
                await _context.SaveChangesAsync();

                return Json(new { isFavorite = false });
            }
            else
            {
                // Chưa có -> thêm mới
                var favorite = new FavoriteLocation
                {
                    UserId = user.Id,
                    Name = model.Name,
                    Lat = model.Lat,
                    Lon = model.Lon,
                    CreatedAt = DateTime.UtcNow
                };

                _context.FavoriteLocations.Add(favorite);
                await _context.SaveChangesAsync();

                return Json(new { isFavorite = true });
            }
        }

        // ================== THÊM YÊU THÍCH (TRƯỜNG HỢP GỌI RIÊNG) ==================
        [HttpPost]
        public async Task<IActionResult> AddFavoriteLocation(decimal lat, decimal lon, string name)
        {
            var user = await GetCurrentUserAsync();
            if (user == null) return Unauthorized();

            var favorite = new FavoriteLocation
            {
                UserId = user.Id,
                Name = name,
                Lat = lat,
                Lon = lon,
                CreatedAt = DateTime.UtcNow
            };

            _context.FavoriteLocations.Add(favorite);
            await _context.SaveChangesAsync();

            return Ok();
        }

        // ================== XOÁ YÊU THÍCH ==================
        [HttpPost]
        public async Task<IActionResult> RemoveFavoriteLocation(decimal lat, decimal lon)
        {
            var user = await GetCurrentUserAsync();
            if (user == null) return Unauthorized();

            var favorite = await _context.FavoriteLocations
                .FirstOrDefaultAsync(f => f.UserId == user.Id && f.Lat == lat && f.Lon == lon);

            if (favorite == null)
                return NotFound("Không tìm thấy địa điểm yêu thích.");

            _context.FavoriteLocations.Remove(favorite);
            await _context.SaveChangesAsync();

            return Ok();
        }

        // ================== CHECK ĐỊA ĐIỂM CÓ ĐANG YÊU THÍCH KHÔNG ==================
        [HttpPost]
        public async Task<IActionResult> CheckFavoriteLocation([FromBody] ToggleFavoriteRequest model)
        {
            if (model == null)
                return BadRequest(new { isFavorite = false });

            var user = await GetCurrentUserAsync();
            if (user == null)
                return Unauthorized(new { isFavorite = false });

            var exists = await _context.FavoriteLocations.AnyAsync(f =>
                f.UserId == user.Id &&
                f.Lat == model.Lat &&
                f.Lon == model.Lon);

            return Json(new { isFavorite = exists });
        }
    }
}

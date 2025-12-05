using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WeatherApp.Data;
using WeatherApp.Models;
using Microsoft.AspNetCore.Http;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace WeatherApp.Controllers
{
    public class HomeController : Controller
    {
        private readonly WeatherDbContext _context;

        public HomeController(WeatherDbContext context)
        {
            _context = context;
        }

        // Trang chủ
        public async Task<IActionResult> Index()
        {
            var email = HttpContext.Session.GetString("UserEmail");
            if (string.IsNullOrEmpty(email))
            {
                return RedirectToAction("Index", "Login");
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user == null)
            {
                return RedirectToAction("Index", "Login");
            }

            ViewBag.UserEmail = email;
            ViewBag.FullName = string.IsNullOrWhiteSpace(user.FullName) ? email : user.FullName;

            // Lấy 5 lịch sử gần nhất
            ViewBag.SearchHistory = await _context.SearchHistory
                .Where(h => h.UserId == user.Id)
                .OrderByDescending(h => h.CreatedAt)
                .Select(h => h.Query)
                .Distinct()
                .Take(5)
                .ToListAsync();

            // Lấy 5 địa điểm yêu thích
            ViewBag.Favorites = await _context.FavoriteLocations
                .Where(f => f.UserId == user.Id)
                .OrderByDescending(f => f.CreatedAt)
                .Take(5)
                .ToListAsync();

            return View();
        }
        /// <summary>
        /// Bấm nút yêu thích:
        /// - Nếu địa điểm CHƯA có trong favorite => thêm mới, trả về isFavorite = true
        /// - Nếu địa điểm ĐÃ có trong favorite   => xoá,   trả về isFavorite = false
        /// </summary>
        [HttpPost]
        public async Task<IActionResult> ToggleFavoriteLocation([FromBody] ToggleFavoriteRequest model)
        {
            // Lấy user hiện tại từ session
            var email = HttpContext.Session.GetString("UserEmail");
            if (string.IsNullOrEmpty(email))
            {
                return Unauthorized();
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user == null)
            {
                return Unauthorized();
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

        // ===== API nho nhỏ cho Ajax =====

        public class AddSearchHistoryRequest
        {
            public string Query { get; set; } = "";
        }

        [HttpPost]
        public async Task<IActionResult> AddSearchHistory([FromBody] AddSearchHistoryRequest model)
        {
            if (model == null || string.IsNullOrWhiteSpace(model.Query))
                return BadRequest();

            var email = HttpContext.Session.GetString("UserEmail");
            if (string.IsNullOrEmpty(email)) return Unauthorized();

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user == null) return Unauthorized();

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

        public class AddFavoriteRequest
        {
            public string Name { get; set; } = "";
            public double Lat { get; set; }
            public double Lon { get; set; }
        }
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
        private async Task<User?> GetCurrentUserAsync()
        {
            var email = HttpContext.Session.GetString("UserEmail");
            if (string.IsNullOrEmpty(email))
                return null;

            return await _context.Users
                .FirstOrDefaultAsync(u => u.Email == email);
        }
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
        public class ToggleFavoriteRequest
        {
            public string Name { get; set; } = "";
            public decimal Lat { get; set; }
            public decimal Lon { get; set; }
        }
        [HttpPost]
        public async Task<IActionResult> CheckFavoriteLocation([FromBody] ToggleFavoriteRequest model)
        {
            if (model == null)
                return BadRequest(new { isFavorite = false });

            var email = HttpContext.Session.GetString("UserEmail");
            if (string.IsNullOrEmpty(email))
                return Unauthorized(new { isFavorite = false });

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user == null)
                return Unauthorized(new { isFavorite = false });

            var exists = await _context.FavoriteLocations.AnyAsync(f =>
                f.UserId == user.Id &&
                f.Lat == (decimal)model.Lat &&
                f.Lon == (decimal)model.Lon);

            return Json(new { isFavorite = exists });
        }

    }

}

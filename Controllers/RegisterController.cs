using Microsoft.AspNetCore.Mvc;
using WeatherApp.Data;
using WeatherApp.Models;
using Microsoft.AspNetCore.Identity;

namespace WeatherApp.Controllers
{
    public class RegisterController : Controller
    {
        private readonly WeatherDbContext _context;
        private readonly IPasswordHasher<User> _passwordHasher;

        public RegisterController(WeatherDbContext context, IPasswordHasher<User> passwordHasher)
        {
            _context = context;
            _passwordHasher = passwordHasher;
        }

        [HttpGet]
        public IActionResult Index()
        {
            ViewData["Title"] = "Đăng ký";
            return View();
        }

        [HttpPost]
        public async Task<IActionResult> Index(string name, string email, string password, string confirm_password)
        {
            // 1. Check confirm password
            if (password != confirm_password)
            {
                ViewBag.Message = "Lỗi: Mật khẩu xác nhận không khớp.";
                return View();
            }

            // 2. Check trùng email
            var existedUser = _context.Users.FirstOrDefault(u => u.Email == email);
            if (existedUser != null)
            {
                ViewBag.Message = "Lỗi: Email này đã được đăng ký.";
                return View();
            }

            // 3. Tạo user mới
            var newUser = new User
            {
                Email = email,
                FullName = name ?? "",
                CreatedAt = DateTime.Now
            };

            // 4. Hash mật khẩu
            newUser.PasswordHash = _passwordHasher.HashPassword(newUser, password);

            // 5. Lưu DB
            _context.Users.Add(newUser);
            await _context.SaveChangesAsync();

            // 6. Chuyển sang Login
            TempData["Success"] = "Đăng ký tài khoản thành công! Vui lòng đăng nhập.";
            return RedirectToAction("Index", "Login");
        }
    }
}

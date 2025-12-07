using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Http;
using WeatherApp.Data;
using WeatherApp.Models;

namespace WeatherApp.Controllers
{
    public class LoginController : Controller
    {
        private readonly WeatherDbContext _context;
        private readonly IPasswordHasher<User> _passwordHasher;

        public LoginController(WeatherDbContext context, IPasswordHasher<User> passwordHasher)
        {
            _context = context;
            _passwordHasher = passwordHasher;
        }

        // GET /Login
        [HttpGet]
        public IActionResult Index()
        {
            if (TempData["Success"] != null)
            {
                ViewBag.Message = TempData["Success"];
            }
            return View();
        }

        // POST /Login
        [HttpPost]
        public IActionResult Index(string email, string password)
        {
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            {
                ViewBag.Message = "Vui lòng nhập email và mật khẩu.";
                return View();
            }

            // Tìm user theo email
            var user = _context.Users.FirstOrDefault(u => u.Email == email);
            if (user == null)
            {
                ViewBag.Message = "Email hoặc mật khẩu không đúng.";
                return View();
            }

            // Verify mật khẩu
            var result = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, password);
            if (result == PasswordVerificationResult.Failed)
            {
                ViewBag.Message = "Email hoặc mật khẩu không đúng.";
                return View();
            }

            // Đăng nhập thành công -> lưu Session
            HttpContext.Session.SetInt32("UserId", user.Id);
            HttpContext.Session.SetString("UserEmail", user.Email);
            HttpContext.Session.SetString("UserFullName", user.FullName ?? "");

            // Chuyển tới trang Home (sau này có thể đổi sang Weather/Index)
            return RedirectToAction("Index", "Home");
        }

        // GET /Logout
        [HttpGet]
        public IActionResult Logout()
        {
            HttpContext.Session.Clear();
            // Sau khi đăng xuất quay về Home – trang public
            return RedirectToAction("Index", "Home");
        }
    }
}

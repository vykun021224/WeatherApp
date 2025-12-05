using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WeatherApp.Models
{
    public class SearchHistory
    {
        [Key]
        public int Id { get; set; }
        public int UserId { get; set; } // Khóa ngoại
        public string Query { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;

        // Navigation property
        [ForeignKey("UserId")]
        public User User { get; set; }
    }
}
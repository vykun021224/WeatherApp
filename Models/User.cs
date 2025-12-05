using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WeatherApp.Models
{
    [Table("users")]   // tên bảng trong SQL
    public class User
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Required]
        [Column("email")]
        public string Email { get; set; } = string.Empty;

        [Required]
        [Column("password_hash")]
        public string PasswordHash { get; set; } = string.Empty;

        [Column("full_name")]
        public string? FullName { get; set; }

        [Column("created_at")]
        public DateTime CreatedAt { get; set; }

        // Nếu bạn có navigation properties thì để lại, ví dụ:
        public ICollection<FavoriteLocation>? FavoriteLocations { get; set; }
        public ICollection<SearchHistory>? SearchHistory { get; set; }
    }
}

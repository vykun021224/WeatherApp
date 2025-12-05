using System;
using WeatherApp.Models;

namespace WeatherApp.Models
{
    public class FavoriteLocation
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string Name { get; set; }

        public decimal? Lat { get; set; }
        public decimal? Lon { get; set; }

        public DateTime CreatedAt { get; set; }

        public User User { get; set; }
    }
}
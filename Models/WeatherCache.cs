using System.ComponentModel.DataAnnotations;

namespace WeatherApp.Models
{
    public class WeatherCache
    {
        public int Id { get; set; }

        public decimal Lat { get; set; }   // đổi từ double
        public decimal Lon { get; set; }   // đổi từ double

        public string Kind { get; set; } = string.Empty;
        public string Payload { get; set; } = string.Empty;
        public DateTime FetchedAt { get; set; }
    }
}
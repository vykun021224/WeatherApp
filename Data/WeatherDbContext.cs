using Microsoft.EntityFrameworkCore;
using WeatherApp.Models;

namespace WeatherApp.Data
{
    public class WeatherDbContext : DbContext
    {
        public WeatherDbContext(DbContextOptions<WeatherDbContext> options)
            : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<FavoriteLocation> FavoriteLocations { get; set; }
        public DbSet<SearchHistory> SearchHistory { get; set; }
        public DbSet<WeatherCache> WeatherCache { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // ====== USERS ======
            modelBuilder.Entity<User>(entity =>
            {
                entity.ToTable("users");          // tên bảng trong DB

                entity.HasKey(e => e.Id);
            });

            // ====== FAVORITE_LOCATIONS ======
            modelBuilder.Entity<FavoriteLocation>(entity =>
            {
                entity.ToTable("favorite_locations");

                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id)
                    .HasColumnName("id");

                entity.Property(e => e.UserId)
                    .HasColumnName("user_id");

                entity.Property(e => e.Name)
                    .HasColumnName("name");

                entity.Property(e => e.Lat)
                    .HasColumnName("lat")
                    .HasColumnType("decimal(9,6)");

                entity.Property(e => e.Lon)
                    .HasColumnName("lon")
                    .HasColumnType("decimal(9,6)");

                entity.Property(e => e.CreatedAt)
                    .HasColumnName("created_at");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.FavoriteLocations)
                    .HasForeignKey(e => e.UserId);
            });

            // ====== SEARCH_HISTORY ======
            modelBuilder.Entity<SearchHistory>(entity =>
            {
                entity.ToTable("search_history");

                entity.HasKey(e => e.Id);

                entity.Property(e => e.Id)
                      .HasColumnName("id");

                entity.Property(e => e.UserId)
                      .HasColumnName("user_id");

                entity.Property(e => e.Query)
                      .HasColumnName("query");

                entity.Property(e => e.CreatedAt)
                      .HasColumnName("created_at");

                entity.HasOne(e => e.User)
                      .WithMany(u => u.SearchHistory)
                      .HasForeignKey(e => e.UserId);
            });

            // ====== WEATHER_CACHE ======
            modelBuilder.Entity<WeatherCache>(entity =>
            {
                entity.ToTable("weather_cache");

                entity.HasKey(e => e.Id);

                entity.Property(e => e.Id)
                      .HasColumnName("id");

                entity.Property(e => e.Lat)
                      .HasColumnName("lat")
                      .HasColumnType("decimal(9,6)");

                entity.Property(e => e.Lon)
                      .HasColumnName("lon")
                      .HasColumnType("decimal(9,6)");

                entity.Property(e => e.Kind)
                      .HasColumnName("kind");

                entity.Property(e => e.Payload)
                      .HasColumnName("payload");

                entity.Property(e => e.FetchedAt)
                      .HasColumnName("fetched_at");
            });
        }
    }
}
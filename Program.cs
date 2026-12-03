namespace TestProject {
    public class Program {
        public static void Main(string[] args) {
            var builder = WebApplication.CreateBuilder(args);

            // Add services to the container.

            builder.Services.AddControllers();

            var homeDirectory = builder.Configuration["HomeDirectory"];

            if (string.IsNullOrEmpty(homeDirectory)) {
                throw new Exception("HomeDirectory is not set");
            }

            builder.Services.AddSingleton(homeDirectory);

            var app = builder.Build();

            // Configure the HTTP request pipeline.

            app.UseHttpsRedirection();

            app.UseStaticFiles();

            app.MapControllers();

            app.Run();
        }
    }
}
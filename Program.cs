using System.Diagnostics;

namespace TestProject {
    public class Program {
        static readonly Dictionary<string, (DateTime WriteTime, string JavaScript)> scriptCache = new();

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

            app.Use(async (context, next) => {
                var requestPath = context.Request.Path.Value;

                if (requestPath is null || !requestPath.EndsWith(".js", StringComparison.OrdinalIgnoreCase)) {
                    await next();
                    return;
                }

                var webRoot = Path.GetFullPath(app.Environment.WebRootPath);
                var jsPath = Path.GetFullPath(Path.Combine(webRoot, requestPath.TrimStart('/')));
                var webRootPrefix = webRoot.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;

                if (!jsPath.StartsWith(webRootPrefix, StringComparison.Ordinal)) {
                    await next();
                    return;
                }

                var tsPath = Path.ChangeExtension(jsPath, ".ts");

                if (!File.Exists(tsPath)) {
                    await next();
                    return;
                }

                var writeTime = File.GetLastWriteTimeUtc(tsPath);

                if (!scriptCache.TryGetValue(tsPath, out var cached) || cached.WriteTime != writeTime) {
                    cached = (writeTime, await TranspileTypeScript(app.Environment.ContentRootPath, tsPath));
                    scriptCache[tsPath] = cached;
                }

                context.Response.ContentType = "text/javascript";
                await context.Response.WriteAsync(cached.JavaScript);
            });

            app.UseStaticFiles();

            app.MapControllers();

            app.Run();
        }

        static async Task<string> TranspileTypeScript(string contentRoot, string tsPath) {
            var script = Path.Combine(contentRoot, "tools", "transpile.mjs");
            var start = new ProcessStartInfo {
                FileName = "node",
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
            };

            start.ArgumentList.Add(script);
            start.ArgumentList.Add(tsPath);

            using var process = Process.Start(start) ?? throw new Exception("Could not start node");
            var outputTask = process.StandardOutput.ReadToEndAsync();
            var errorTask = process.StandardError.ReadToEndAsync();
            await process.WaitForExitAsync();

            var output = await outputTask;
            var error = await errorTask;

            if (process.ExitCode != 0) {
                throw new Exception(string.IsNullOrWhiteSpace(error) ? "Failed to transpile " + tsPath : error);
            }

            return output;
        }
    }
}
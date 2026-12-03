using Microsoft.AspNetCore.Mvc;

namespace TestProject.Controllers {
    [ApiController]
    [Route("api")]
    public class HomeController : ControllerBase {
        private readonly string _homeDirectory;

        public HomeController(string homeDirectory) {
            _homeDirectory = homeDirectory;
        }

        [HttpGet]
        public object Get() {
            var root = new DirectoryInfo(_homeDirectory);
            var entries = root.EnumerateFileSystemInfos()
                .Select(entry => new {
                    name= entry.Name,
                    isDirectory = entry is DirectoryInfo,
                    size = entry is FileInfo file ? file.Length : 0
                })
                .OrderBy(entry => entry.isDirectory ? 0 : 1)
                .ThenBy(entry => entry.name)
                .ToList();

            return new {
                fileCount = entries.Count(entry => !entry.isDirectory),
                folderCount = entries.Count(entry => entry.isDirectory),
                totalSize = entries.Sum(entry => entry.size),
                entries
            };
        }
    }
}
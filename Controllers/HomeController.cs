using Microsoft.AspNetCore.Mvc;
using System.IO.Compression;

namespace TestProject.Controllers {
    [ApiController]
    [Route("api")]
    public class HomeController : ControllerBase {
        private readonly string _homeDirectory;

        public HomeController(string homeDirectory) {
            _homeDirectory = homeDirectory;
        }

        private string? ResolvePath(string? path) {
            var root = Path.GetFullPath(_homeDirectory);
            var combined = Path.GetFullPath(Path.Combine(root, path ?? ""));
            var rootPrefix = root.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;

            if (combined != root && !combined.StartsWith(rootPrefix, StringComparison.Ordinal)) {
                return null;
            }

            return combined;
        }

        [HttpGet]
        public IActionResult Get([FromQuery] string? path) {
            var fullPath = ResolvePath(path);
            if (fullPath == null) {
                return BadRequest("Invalid path");
            }

            var directory = new DirectoryInfo(fullPath);
            if (!directory.Exists) {
                return NotFound("Directory not found");
            }

            var entries = directory.EnumerateFileSystemInfos()
                .Select(entry => new {
                    name= entry.Name,
                    isDirectory = entry is DirectoryInfo,
                    size = entry is FileInfo file ? file.Length : 0
                })
                .OrderBy(entry => entry.isDirectory ? 0 : 1)
                .ThenBy(entry => entry.name)
                .ToList();

            var relative = Path.GetRelativePath(_homeDirectory, fullPath);

            if (relative == ".") {
                relative = "";
            }

            return Ok(new {
                path = relative,
                rootName = relative == "" ? directory.Name : null,
                fileCount = entries.Count(entry => !entry.isDirectory),
                folderCount = entries.Count(entry => entry.isDirectory),
                totalSize = entries.Sum(entry => entry.size),
                entries
            });
        }

        [HttpGet("download")]
        public IActionResult Download([FromQuery] string? path) {
            var fullPath = ResolvePath(path);
            if (fullPath == null) {
                return BadRequest("Invalid path");
            }

            var directory = new DirectoryInfo(fullPath);

            if (directory.Exists) {
                var tempZip = Path.Combine(Path.GetTempPath(), Guid.NewGuid() + ".zip");

                ZipFile.CreateFromDirectory(directory.FullName, tempZip);

                var stream = new FileStream(tempZip, FileMode.Open, FileAccess.Read, FileShare.Read, 4096, FileOptions.DeleteOnClose);

                return File(stream, "application/zip", directory.Name + ".zip");
            }

            var file = new FileInfo(fullPath);
            if (!file.Exists) {
                return NotFound("File not found");
            }

            return PhysicalFile(file.FullName, "application/octet-stream", file.Name);
        }

        [HttpPost("upload")]
        public async Task<IActionResult> Upload([FromQuery] string? path, IFormFile? file, [FromForm] string? relativePath) {
            if (file == null || file.Length == 0) {
                return BadRequest("No file uploaded");
            }

            var relative = string.IsNullOrWhiteSpace(relativePath)
                ? Path.GetFileName(file.FileName)
                : relativePath.Replace("\\", "/");
            var segments = relative.Split('/', StringSplitOptions.RemoveEmptyEntries);

            if (segments.Length == 0 || segments.Any(segment => segment == "." || segment == "..")) {
                return BadRequest("Invalid file name");
            }

            var safeRelative = string.Join("/", segments);
            var directoryPath = ResolvePath(path);

            if (directoryPath == null) {
                return BadRequest("Invalid path");
            }

            var directory = new DirectoryInfo(directoryPath);

            if (!directory.Exists) {
                return NotFound("Directory not found");
            }

            var relativeFile = string.IsNullOrEmpty(path) ? safeRelative : path + "/" + safeRelative;
            var destination = ResolvePath(relativeFile);

            if (destination == null) {
                return BadRequest("Invalid path");
            }

            Directory.CreateDirectory(Path.GetDirectoryName(destination)!);

            await using var output = System.IO.File.Create(destination);
            await file.CopyToAsync(output);

            return Ok();
        }

        [HttpGet("search")]
        public IActionResult Search([FromQuery] string? q) {
            if (string.IsNullOrWhiteSpace(q)) {
                return BadRequest("Enter a search query");
            }

            var root = new DirectoryInfo(_homeDirectory);
            var entries = root.EnumerateFileSystemInfos("*", SearchOption.AllDirectories)
                .Where(entry => entry.Name.Contains(q, StringComparison.OrdinalIgnoreCase))
                .Select(entry => new {
                    name = Path.GetRelativePath(_homeDirectory, entry.FullName).Replace("\\", "/"),
                    isDirectory = entry is DirectoryInfo,
                    size = entry is FileInfo file ? file.Length : 0
                })
                .OrderBy(entry => entry.isDirectory ? 0 : 1)
                .ThenBy(entry => entry.name)
                .ToList();

            return Ok(new {
                path = "",
                query = q,
                fileCount = entries.Count(entry => !entry.isDirectory),
                folderCount = entries.Count(entry => entry.isDirectory),
                totalSize = entries.Sum(entry => entry.size),
                entries
            });
        }

        [HttpDelete("delete")]
        public IActionResult Delete([FromQuery] string? path) {
            var fullPath = ResolvePath(path);
            if (fullPath == null) {
                return BadRequest("Invalid path");
            }

            if (string.Equals(fullPath, Path.GetFullPath(_homeDirectory), StringComparison.Ordinal)) {
                return BadRequest("Cannot delete root directory");
            }

            var file = new FileInfo(fullPath);
            if (file.Exists) {
                file.Delete();
            } else {
                var directory = new DirectoryInfo(fullPath);
                if (directory.Exists) {
                    directory.Delete(true);
                }
            }

            return Ok();
        }

        private static void CopyDirectory(string sourcePath, string destinationPath) {
            Directory.CreateDirectory(destinationPath);

            foreach (var file in Directory.GetFiles(sourcePath)) {
                System.IO.File.Copy(file, Path.Combine(destinationPath, Path.GetFileName(file)));
            }

            foreach (var directory in Directory.GetDirectories(sourcePath)) {
                CopyDirectory(directory, Path.Combine(destinationPath, Path.GetFileName(directory)));
            }
        }

        [HttpPost("copy")]
        public IActionResult Copy([FromQuery] string? source, [FromQuery] string? destination) {
            var sourcePath = ResolvePath(source);
            if (sourcePath == null || string.IsNullOrEmpty(source)) {
                return BadRequest("Invalid path");
            }

            var destinationDirectory = ResolvePath(destination);

            if (destinationDirectory == null || !Directory.Exists(destinationDirectory)) {
                return BadRequest("Invalid destination path");
            }

            var name = Path.GetFileName(sourcePath.TrimEnd(Path.DirectorySeparatorChar));
            var target = Path.GetFullPath(Path.Combine(destinationDirectory, name));
            var rootPrefix = Path.GetFullPath(_homeDirectory).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            
            if (!target.StartsWith(rootPrefix, StringComparison.Ordinal)) {
                return BadRequest("Invalid destination path");
            }

            var sourcePrefix = sourcePath.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;

            if (Directory.Exists(sourcePath) && (target == sourcePath || target.StartsWith(sourcePrefix, StringComparison.Ordinal))) {
                return BadRequest("Cannot copy directory into itself");
            }

            if (System.IO.File.Exists(target) || Directory.Exists(target)) {
                return BadRequest("An item with the same name already exists");
            }

            if (System.IO.File.Exists(sourcePath)) {
                System.IO.File.Copy(sourcePath, target);
            } else if (Directory.Exists(sourcePath)) {
                CopyDirectory(sourcePath, target);
            } else return NotFound("Item not found");

            return Ok();
        }

        [HttpPost("move")]
        public IActionResult Move([FromQuery] string? source, [FromQuery] string? destination) {
            var sourcePath = ResolvePath(source);

            if (sourcePath == null || string.IsNullOrEmpty(source)) {
                return BadRequest("Invalid path");
            }

            var destinationDirectory = ResolvePath(destination);

            if (destinationDirectory == null || !Directory.Exists(destinationDirectory)) {
                return BadRequest("Invalid destination path");
            }

            var name = Path.GetFileName(sourcePath.TrimEnd(Path.DirectorySeparatorChar));
            var target = Path.GetFullPath(Path.Combine(destinationDirectory, name));
            var rootPrefix = Path.GetFullPath(_homeDirectory).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            
            if (!target.StartsWith(rootPrefix, StringComparison.Ordinal)) {
                return BadRequest("Invalid destination path");
            }

            var sourcePrefix = sourcePath.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;

            if (Directory.Exists(sourcePath) && (target == sourcePath || target.StartsWith(sourcePrefix, StringComparison.Ordinal))) {
                return BadRequest("Cannot move directory into itself");
            }

            if (System.IO.File.Exists(target) || Directory.Exists(target)) {
                return BadRequest("An item with the same name already exists");
            }

            if (System.IO.File.Exists(sourcePath)) {
                System.IO.File.Move(sourcePath, target);
            } else if (Directory.Exists(sourcePath)) {
                Directory.Move(sourcePath, target);
            } else return NotFound("Item not found");

            return Ok();
        }
    }
}
using System.Xml.Linq;
using Xunit;

namespace Komorebi.Tests;

public class ProjectDependenciesTests
{
    [Theory]
    [InlineData("Komorebi.Domain")]
    [InlineData("Komorebi.Application", "Komorebi.Domain")]
    [InlineData("Komorebi.Infrastructure", "Komorebi.Application", "Komorebi.Domain")]
    [InlineData("Komorebi.Api", "Komorebi.Application", "Komorebi.Infrastructure")]
    public void ProductionProjectsReferenceOnlyAllowedLayers(string project, params string[] allowed)
    {
        var root = FindBackendRoot();
        var projectFile = Path.Combine(root, "src", project, project + ".csproj");

        var referenced = XDocument.Load(projectFile)
            .Descendants("ProjectReference")
            .Select(reference => reference.Attribute("Include")?.Value ?? "")
            .Select(path => Path.GetFileNameWithoutExtension(path.Replace('\\', '/')))
            .OrderBy(name => name, StringComparer.Ordinal)
            .ToArray();

        Assert.Equal(allowed.OrderBy(name => name, StringComparer.Ordinal).ToArray(), referenced);
    }

    private static string FindBackendRoot()
    {
        for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
        {
            if (File.Exists(Path.Combine(folder.FullName, "Komorebi.sln")))
            {
                return folder.FullName;
            }
        }

        throw new DirectoryNotFoundException("Không tìm thấy Komorebi.sln.");
    }
}

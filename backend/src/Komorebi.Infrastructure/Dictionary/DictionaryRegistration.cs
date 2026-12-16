using Komorebi.Application.Dictionary;
using Microsoft.Extensions.DependencyInjection;

namespace Komorebi.Infrastructure.Dictionary;

public static class DictionaryRegistration
{
    public static IServiceCollection AddDictionary(this IServiceCollection services, string? connectionString)
    {
        services.AddScoped(_ => new PostgresDictionaryStore(connectionString));
        services.AddScoped<IPublicDictionaryReader>(provider => provider.GetRequiredService<PostgresDictionaryStore>());
        services.AddScoped<IDictionaryReports>(provider => provider.GetRequiredService<PostgresDictionaryStore>());
        services.AddScoped<IDictionaryImport>(provider => provider.GetRequiredService<PostgresDictionaryStore>());
        services.AddScoped<IDictionaryEditor>(provider => provider.GetRequiredService<PostgresDictionaryStore>());
        return services;
    }
}

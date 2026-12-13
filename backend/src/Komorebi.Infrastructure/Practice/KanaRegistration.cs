using Komorebi.Application.Practice;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Komorebi.Infrastructure.Practice;

public static class KanaRegistration
{
    public static IServiceCollection AddPublicKana(this IServiceCollection services, string? connectionString)
    {
        services.AddDbContext<KanaDbContext>(options =>
            options.UseNpgsql(connectionString, postgres => postgres.CommandTimeout(5)));
        services.AddScoped<IPublicKanaReader, PostgresPublicKanaReader>();
        return services;
    }
}

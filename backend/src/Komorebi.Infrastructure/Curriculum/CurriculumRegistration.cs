using Komorebi.Application.Curriculum;
using Microsoft.Extensions.DependencyInjection;

namespace Komorebi.Infrastructure.Curriculum;

public static class CurriculumRegistration
{
    public static IServiceCollection AddCurriculum(this IServiceCollection services, string? connectionString)
    {
        services.AddScoped<IPublishedCurriculumReader>(_ => new PostgresPublishedCurriculumReader(connectionString));
        services.AddScoped<IExamAttempts>(_ => new PostgresExamAttempts(connectionString));
        services.AddScoped<IContentModeration>(_ => new PostgresContentModeration(connectionString));
        services.AddScoped<IGrammarExercises>(_ => new PostgresGrammarExercises(connectionString));
        services.AddScoped<IGrammarAuthoring>(_ => new PostgresGrammarAuthoring(connectionString));
        services.AddScoped<IBankAuthoring>(_ => new PostgresBankAuthoring(connectionString));
        return services;
    }
}

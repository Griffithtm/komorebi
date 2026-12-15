using Komorebi.Application.Classes;
using Microsoft.Extensions.DependencyInjection;

namespace Komorebi.Infrastructure.Classes;

public static class ClassesRegistration
{
    public static IServiceCollection AddClasses(this IServiceCollection services, string? connectionString)
    {
        return services.AddScoped<IClassroomStore>(_ => new PostgresClassroomStore(connectionString))
            .AddScoped<ITeacherApplicationStore>(_ => new PostgresTeacherApplicationStore(connectionString))
            .AddScoped<IAssignmentStore>(_ => new PostgresAssignmentStore(connectionString))
            .AddScoped<IClassActivityStore>(sp => new PostgresClassActivityStore(connectionString,
                sp.GetRequiredService<Komorebi.Application.Accounts.INotificationWriter>()))
            .AddScoped<IGradebookStore>(_ => new PostgresGradebookStore(connectionString));
    }
}

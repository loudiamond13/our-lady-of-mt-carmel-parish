namespace OLMCP.Server.Shared.Email;

internal static class EmailSetup
{
    public static IServiceCollection AddEmail(this IServiceCollection services)
    {
        services.AddSingleton(provider => MailSettings.Read(
            provider.GetRequiredService<IConfiguration>(), provider.GetRequiredService<IHostEnvironment>()));
        services.AddSingleton<EmailLink>();
        services.AddSingleton<EmailWakeUp>();
        services.AddScoped<EmailQueue>();
        services.AddSingleton<EmailLimit>();
        services.AddSingleton<IEmailSender, MailSender>();
        services.AddSingleton<EmailSending>();
        services.AddSingleton<EmailCleanUp>();
        services.AddHostedService<EmailWorker>();
        return services;
    }
}

namespace OLMCP.Server.Shared.Errors;

// The owner approved both texts word for word (D-51).
internal static class ErrorMessages
{
    public const string SaveConflict =
        "Someone else changed this while you were editing. Your changes were not saved. Reload to see the latest version, then make your changes again.";

    public static string ServerError(string reference) =>
        $"Something went wrong on our side. Please try again. If it keeps happening, contact the parish office and give this reference: {reference}.";
}

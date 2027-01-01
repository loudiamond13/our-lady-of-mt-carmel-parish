// Stand-ins for the errors of the mail library, with numbers and words of their own. The log knows
// them by their namespace.
namespace MailKit.Planted
{
    internal enum PlantedStatus
    {
        Refused = 550,
    }

    // It carries its numbers under the names the mail library uses.
    internal sealed class PlantedSendException(string message, Exception? inner = null) : Exception(message, inner)
    {
        public PlantedStatus StatusCode { get; init; }

        public int ErrorCode { get; init; }
    }
}

namespace MimeKit
{
    internal sealed class PlantedParseException(string message) : Exception(message);
}

// Only looks like the mail library.
namespace MailKitten
{
    internal sealed class PlantedOtherException(string message) : Exception(message);
}

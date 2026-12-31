// Stand-ins for the errors of the mail library. The log knows them by their namespace,
// so the tests need no mail package.
namespace MailKit.Planted
{
    internal sealed class PlantedSendException(string message, Exception? inner = null) : Exception(message, inner);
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

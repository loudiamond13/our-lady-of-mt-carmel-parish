using System.Buffers;
using System.Buffers.Text;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace OLMCP.Server.Shared.Preview;

// The pass of one browser: an end time, signed with a key made from the code (D-245, D-301).
// Only For makes one, so there is no pass without a real code.
internal sealed class PreviewPass
{
    private const int CodeLength = 20;

    // A pass is an end time, a dot and a signature. That is shorter than this.
    private const int LongestPass = 64;

    // How long a browser stays open (D-245).
    public static readonly TimeSpan Life = TimeSpan.FromDays(30);

    // Letters and digits without 0, O, 1, I and L (D-287).
    private static readonly SearchValues<char> Allowed = SearchValues.Create("ABCDEFGHJKMNPQRSTUVWXYZ23456789");

    private readonly byte[] codeHash;
    private readonly byte[] key;
    private readonly TimeProvider clock;

    private PreviewPass(string code, TimeProvider clock)
    {
        var bytes = Encoding.UTF8.GetBytes(code);
        codeHash = SHA256.HashData(bytes);
        key = HKDF.DeriveKey(HashAlgorithmName.SHA256, bytes, 32, info: "preview-pass-v1"u8.ToArray());
        this.clock = clock;
    }

    // Nothing for a value that is not a code. Its letters are capitals.
    public static PreviewPass? For(string? code, TimeProvider clock)
    {
        var plain = WithoutBreaks(code ?? "");
        return plain.Length == CodeLength && !plain.AsSpan().ContainsAnyExcept(Allowed) ? new(plain, clock) : null;
    }

    // A typed code may have small letters (D-287).
    public bool IsCode(string typed)
    {
        // Only a to z: some letters outside ASCII have an ASCII capital.
        var plain = string.Concat(WithoutBreaks(typed).Select(Capital));
        return CryptographicOperations.FixedTimeEquals(SHA256.HashData(Encoding.UTF8.GetBytes(plain)), codeHash);
    }

    public string Issue()
    {
        var until = clock.GetUtcNow().Add(Life).ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture);
        return $"{until}.{Sign(until)}";
    }

    public bool IsValid(string? pass)
    {
        if (pass is null || pass.Length > LongestPass || pass.Split('.') is not [var until, var mark])
        {
            return false;
        }

        return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(Sign(until)), Encoding.UTF8.GetBytes(mark))
            && long.TryParse(until, NumberStyles.None, CultureInfo.InvariantCulture, out var end)
            && clock.GetUtcNow().ToUnixTimeSeconds() < end;
    }

    private static string WithoutBreaks(string text) =>
        string.Concat(text.Where(character => !char.IsWhiteSpace(character) && character != '-'));

    private static char Capital(char character) =>
        char.IsAsciiLetterLower(character) ? char.ToUpperInvariant(character) : character;

    private string Sign(string text) =>
        Base64Url.EncodeToString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(text)));
}

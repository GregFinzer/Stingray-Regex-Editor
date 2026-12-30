using System;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

static string Decode(string value) => Encoding.UTF8.GetString(Convert.FromBase64String(value));
static void Emit(object value) => Console.WriteLine(JsonSerializer.Serialize(value));

try
{
    string flags = Console.ReadLine();
    RegexOptions options = RegexOptions.None;
    foreach (char flag in flags)
        options |= flag switch
        {
            'i' => RegexOptions.IgnoreCase,
            'm' => RegexOptions.Multiline,
            's' => RegexOptions.Singleline,
            'x' => RegexOptions.IgnorePatternWhitespace,
            'n' => RegexOptions.ExplicitCapture,
            'r' => RegexOptions.RightToLeft,
            'c' => RegexOptions.Compiled,
            'e' => RegexOptions.ECMAScript,
            'v' => RegexOptions.CultureInvariant,
            _ => RegexOptions.None
        };
    var regex = new Regex(Decode(Console.ReadLine()), options, TimeSpan.FromSeconds(1));
    Emit(regex.GetGroupNames());
    while (Console.ReadLine() is string line)
    {
        var matches = regex.Matches(Decode(line)).Cast<Match>().Take(flags.Contains('L') ? 1 : 10001);
        Emit(matches.Select(match => match.Groups.Cast<Group>().Select(group =>
            group.Success ? new[] { group.Index, group.Index + group.Length } : null)));
    }
}
catch (Exception error) when (error is ArgumentException or RegexMatchTimeoutException)
{
    Emit(error.Message);
}

import java.io.*;
import java.util.*;
import java.util.regex.*;
import static java.nio.charset.StandardCharsets.UTF_8;

class MatcherApp {
    static String decode(String input) {
        return new String(Base64.getDecoder().decode(input), UTF_8);
    }

    public static void main(String[] args) throws IOException {
        var input = new BufferedReader(new InputStreamReader(System.in, UTF_8));
        String flags = input.readLine();
        String options = flags.replaceAll("[^imsx]", "");
        try {
            Pattern pattern = Pattern.compile((options.isEmpty() ? "" : "(?" + options + ")") + decode(input.readLine()));
            System.out.println("[]");
            String line;
            while ((line = input.readLine()) != null) {
                Matcher match = pattern.matcher(decode(line));
                int limit = flags.contains("L") ? 1 : 10001;
                var rows = new StringJoiner(",", "[", "]");
                while (limit-- > 0 && match.find()) {
                    var groups = new StringJoiner(",", "[", "]");
                    for (int i = 0; i <= match.groupCount(); i++)
                        groups.add(match.start(i) < 0 ? "null" : "[" + match.start(i) + "," + match.end(i) + "]");
                    rows.add(groups.toString());
                }
                System.out.println(rows);
            }
        } catch (PatternSyntaxException error) {
            System.out.println("\"Invalid Java pattern at index " + error.getIndex() + "\"");
        }
    }
}

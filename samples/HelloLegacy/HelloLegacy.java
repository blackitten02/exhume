import java.util.Vector;

/**
 * HelloLegacy — a hand-written Java 1.4-era console application (Task 10 / NFR-04).
 *
 * Demonstrates:
 *   - Raw type usage (java.util.Vector without generics)
 *   - One instance field, one static field
 *   - A constructor
 *   - Four methods (including one static main)
 *   - A for loop and an if/else block
 *   - Compiles cleanly on JDK 21+ (no reserved words used as identifiers)
 */
public class HelloLegacy {

    private String name;
    private static int greetingCount = 0;
    private Vector messages;

    public HelloLegacy(String name) {
        this.name = name;
        this.messages = new Vector();
    }

    public void addMessage(String message) {
        messages.addElement(message);
    }

    public void greetAll() {
        for (int i = 0; i < messages.size(); i++) {
            String msg = (String) messages.elementAt(i);
            if (i == 0) {
                System.out.println("Hello, " + name + "! " + msg);
            } else {
                System.out.println("Also: " + msg);
            }
            greetingCount++;
        }
    }

    public static int getGreetingCount() {
        return greetingCount;
    }

    public static void main(String[] args) {
        HelloLegacy hl = new HelloLegacy("World");
        hl.addMessage("Welcome to EXHUME.");
        hl.addMessage("Legacy code, resurrected.");
        hl.greetAll();
        System.out.println("Total greetings: " + getGreetingCount());
    }
}

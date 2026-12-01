import java.util.Vector;

/**
 * SimpleCalculator — Java 1.4-era sample (NFR-04, Sample A).
 *
 * Features exercised:
 *   - Two fields: one static (operationCount), one instance (result)
 *   - A constructor
 *   - Four methods: add, subtract (private), printHistory (uses for loop), main (static)
 *   - A for loop, an if/else block, and a try/catch block
 *   - Raw type usage: java.util.Vector without generics
 *   - No enum or assert as identifiers — compiles cleanly on JDK 21
 */
public class SimpleCalculator {

    private static int operationCount = 0;
    private double result;
    private Vector history;

    public SimpleCalculator(double initial) {
        this.result = initial;
        this.history = new Vector();
        history.addElement("init:" + initial);
    }

    public double add(double value) {
        result = result + value;
        operationCount++;
        history.addElement("add:" + value);
        return result;
    }

    private double subtract(double value) {
        result = result - value;
        operationCount++;
        history.addElement("sub:" + value);
        return result;
    }

    public void printHistory() {
        System.out.println("Operation history (" + history.size() + " entries):");
        for (int i = 0; i < history.size(); i++) {
            if (i == 0) {
                System.out.println("  [init] " + history.elementAt(i));
            } else {
                System.out.println("  [" + i + "] " + history.elementAt(i));
            }
        }
    }

    public static void main(String[] args) {
        try {
            SimpleCalculator calc = new SimpleCalculator(10.0);
            calc.add(5.0);
            calc.subtract(3.0);
            calc.printHistory();
            System.out.println("Result: " + calc.result);
            System.out.println("Total operations: " + operationCount);
        } catch (Exception e) {
            System.out.println("Error: " + e.getMessage());
        }
    }
}

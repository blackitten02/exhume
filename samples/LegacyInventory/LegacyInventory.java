import java.util.Vector;

/**
 * LegacyInventory — Java 1.4-era sample (NFR-04, Sample B).
 *
 * Features exercised:
 *   - Multiple top-level types in one file (LegacyInventory + package-private helper Item)
 *   - A while loop and a switch statement
 *   - An implements relationship (LegacyInventory implements Displayable)
 *   - Uses "enum" as a variable name — CANNOT compile on JDK 21 (tests COMPILE_FAILED path)
 */
interface Displayable {
    void display();
}

class Item {
    String name;
    int quantity;

    Item(String name, int quantity) {
        this.name = name;
        this.quantity = quantity;
    }
}

public class LegacyInventory implements Displayable {

    private Vector items;
    private String category;

    public LegacyInventory(String category) {
        this.category = category;
        this.items = new Vector();
    }

    public void addItem(String name, int quantity) {
        // "enum" used as a variable name — illegal in Java 5+ (keyword), causes COMPILE_FAILED
        int enum = quantity;
        items.addElement(new Item(name, enum));
    }

    public void display() {
        System.out.println("Inventory: " + category);
        int index = 0;
        while (index < items.size()) {
            Item item = (Item) items.elementAt(index);
            int status;
            switch (item.quantity) {
                case 0:
                    status = 0;
                    break;
                case 1:
                    status = 1;
                    break;
                default:
                    status = 2;
                    break;
            }
            System.out.println("  " + item.name + " qty=" + item.quantity + " status=" + status);
            index++;
        }
    }

    public static void main(String[] args) {
        LegacyInventory inv = new LegacyInventory("Electronics");
        inv.addItem("Keyboard", 3);
        inv.addItem("Mouse", 0);
        inv.display();
    }
}

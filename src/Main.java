public class Main {
    public static void main(String[] args) {
        System.out.println("Bem vindo a Lanchonete Lira!");
        System.out.println("==============================");

        Item item1 = new Item("Esfiha de Carne", 10.99, 1);
        Item item2 = new Item("Croissant de Chocolate", 15.00, 2);
        Item item3 = new Item("Pepsi Black Lata", 15.99,3);
        Item item4 = new Item("Coxinha de Frango", 7.50, 4);

        Carrinho c = new Carrinho();

        c.adicionarItem(item1);
        c.adicionarItem(item3);
        c.adicionarItem(item2);

        c.removerItem(2);

        c.calcularPreco();


    }
}
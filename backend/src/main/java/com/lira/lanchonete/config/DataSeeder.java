package com.lira.lanchonete.config;

import com.lira.lanchonete.domain.Category;
import com.lira.lanchonete.domain.Order;
import com.lira.lanchonete.domain.OrderStatus;
import com.lira.lanchonete.domain.PaymentMethod;
import com.lira.lanchonete.domain.Product;
import com.lira.lanchonete.domain.User;
import com.lira.lanchonete.domain.UserRole;
import com.lira.lanchonete.repository.CategoryRepository;
import com.lira.lanchonete.repository.OrderRepository;
import com.lira.lanchonete.repository.ProductRepository;
import com.lira.lanchonete.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Component
@Profile("dev")
public class DataSeeder implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(CategoryRepository categoryRepository,
                      ProductRepository productRepository,
                      OrderRepository orderRepository,
                      UserRepository userRepository,
                      PasswordEncoder passwordEncoder) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() == 0) {
            seedUsers();
        }
        if (categoryRepository.count() == 0) {
            seedCatalog();
        }
        if (orderRepository.count() == 0) {
            seedSampleOrders();
        }
    }

    private void seedUsers() {
        userRepository.saveAll(List.of(
                new User(
                        "Administrador Lira",
                        "admin@lanchonetelira.com",
                        passwordEncoder.encode("admin123"),
                        UserRole.ADMIN
                ),
                new User(
                        "Equipe Cozinha",
                        "cozinha@lanchonetelira.com",
                        passwordEncoder.encode("cozinha123"),
                        UserRole.KITCHEN
                )
        ));
    }

    private void seedCatalog() {
        Category salgados = categoryRepository.save(
                new Category("Salgados Clássicos", "Assados e fritos na hora com receita da casa", 1)
        );
        Category burgers = categoryRepository.save(
                new Category("Lanches Artesanais", "Pão brioche selado na manteiga e blend bovino fresco", 2)
        );
        Category doces = categoryRepository.save(
                new Category("Doces & Folhados", "Confeitaria artesanal e folhados crocantes", 3)
        );
        Category bebidas = categoryRepository.save(
                new Category("Bebidas Geladas", "Refrigerantes, sucos naturais e cafés", 4)
        );

        productRepository.saveAll(List.of(
                new Product(
                        "Esfiha de Carne",
                        "Massa leve e macia recheada com carne bovina temperada, cebola, tomate e toque de limão.",
                        new BigDecimal("10.99"),
                        "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80",
                        salgados
                ),
                new Product(
                        "Coxinha de Frango",
                        "Casquinha dourada super crocante com recheio cremoso de frango desfiado e tempero caseiro.",
                        new BigDecimal("7.50"),
                        "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80",
                        salgados
                ),
                new Product(
                        "Lira Smash Duplo",
                        "Dois blends smash 90g, queijo cheddar inglês derretido, picles artesanal e molho especial no brioche.",
                        new BigDecimal("28.90"),
                        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
                        burgers
                ),
                new Product(
                        "X-Salada Clássico Lira",
                        "Hambúrguer artesanal 160g, queijo prato, alface americana crocante, tomate fresco e maionese verde.",
                        new BigDecimal("24.50"),
                        "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80",
                        burgers
                ),
                new Product(
                        "Croissant de Chocolate",
                        "Massa folhada francesa amanteigada recheada com chocolate meio amargo derretido.",
                        new BigDecimal("15.00"),
                        "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
                        doces
                ),
                new Product(
                        "Pepsi Black Lata",
                        "Lata 350ml trincando de gelada, zero açúcar.",
                        new BigDecimal("6.99"),
                        "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80",
                        bebidas
                ),
                new Product(
                        "Suco Natural de Laranja",
                        "Copo 400ml espremido na hora, sem adição de conservantes.",
                        new BigDecimal("11.90"),
                        "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=800&q=80",
                        bebidas
                )
        ));
    }

    private void seedSampleOrders() {
        List<Product> products = productRepository.findAll();
        if (products.size() < 4) {
            return;
        }

        Order completed = new Order("Mariana Costa", "Mesa 04", PaymentMethod.PIX);
        completed.addItem(products.get(2), 1, "Ponto bem passado");
        completed.addItem(products.get(5), 1, "Com gelo e limão");
        completed.setStatus(OrderStatus.COMPLETED);

        Order preparing = new Order("Carlos Eduardo", "Balcão", PaymentMethod.CREDIT_CARD);
        preparing.addItem(products.get(0), 2, null);
        preparing.addItem(products.get(1), 1, null);
        preparing.setStatus(OrderStatus.PREPARING);

        Order received = new Order("Beatriz Rocha", "Mesa 02", PaymentMethod.DEBIT_CARD);
        received.addItem(products.get(4), 1, "Aquecer levemente");
        received.addItem(products.get(6), 1, "Sem açúcar");
        received.setStatus(OrderStatus.RECEIVED);

        orderRepository.saveAll(List.of(completed, preparing, received));
    }
}

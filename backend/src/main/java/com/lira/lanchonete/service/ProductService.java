package com.lira.lanchonete.service;

import com.lira.lanchonete.domain.Category;
import com.lira.lanchonete.domain.Product;
import com.lira.lanchonete.dto.catalog.ProductRequest;
import com.lira.lanchonete.dto.catalog.ProductResponse;
import com.lira.lanchonete.exception.BusinessRuleException;
import com.lira.lanchonete.exception.ResourceNotFoundException;
import com.lira.lanchonete.repository.OrderRepository;
import com.lira.lanchonete.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryService categoryService;
    private final OrderRepository orderRepository;

    public ProductService(ProductRepository productRepository,
                          CategoryService categoryService,
                          OrderRepository orderRepository) {
        this.productRepository = productRepository;
        this.categoryService = categoryService;
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> listCatalog(Long categoryId, boolean onlyAvailable) {
        return productRepository.findCatalog(categoryId, onlyAvailable)
                .stream()
                .map(ProductResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse findById(Long id) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado com ID: " + id));
        return ProductResponse.from(product);
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Category category = categoryService.findEntityById(request.categoryId());

        Product product = new Product(
                request.name().trim(),
                request.description(),
                request.price(),
                request.imageUrl(),
                category
        );

        if (request.available() != null) {
            product.setAvailable(request.available());
        }

        Product saved = productRepository.save(product);
        return ProductResponse.from(saved);
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado com ID: " + id));

        Category category = categoryService.findEntityById(request.categoryId());

        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setImageUrl(request.imageUrl());
        product.setCategory(category);

        if (request.available() != null) {
            product.setAvailable(request.available());
        }

        return ProductResponse.from(product);
    }

    @Transactional
    public ProductResponse toggleAvailability(Long id) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado com ID: " + id));
        product.setAvailable(!product.isAvailable());
        return ProductResponse.from(product);
    }

    @Transactional
    public void delete(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado com ID: " + id));
        if (orderRepository.existsByItemsProductId(id)) {
            throw new BusinessRuleException(
                    "Este produto já possui histórico de pedidos. Pause a disponibilidade em vez de excluí-lo."
            );
        }
        productRepository.delete(product);
    }
}

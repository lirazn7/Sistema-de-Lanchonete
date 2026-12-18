package com.lira.lanchonete.service;

import com.lira.lanchonete.domain.Category;
import com.lira.lanchonete.dto.catalog.CategoryRequest;
import com.lira.lanchonete.dto.catalog.CategoryResponse;
import com.lira.lanchonete.exception.BusinessRuleException;
import com.lira.lanchonete.exception.ResourceNotFoundException;
import com.lira.lanchonete.repository.CategoryRepository;
import com.lira.lanchonete.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public CategoryService(CategoryRepository categoryRepository, ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listAll() {
        return categoryRepository.findAllByOrderByDisplayOrderAsc()
                .stream()
                .map(CategoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Category findEntityById(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada com ID: " + id));
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        String cleanName = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCase(cleanName)) {
            throw new BusinessRuleException("Já existe uma categoria com o nome: " + cleanName);
        }

        Category category = new Category(cleanName, request.description(), request.displayOrder());
        Category saved = categoryRepository.save(category);
        return CategoryResponse.from(saved);
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = findEntityById(id);
        String cleanName = request.name().trim();

        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(cleanName, id)) {
            throw new BusinessRuleException("Já existe outra categoria com o nome: " + cleanName);
        }

        category.setName(cleanName);
        category.setDescription(request.description());
        category.setDisplayOrder(request.displayOrder());
        return CategoryResponse.from(category);
    }

    @Transactional
    public void delete(Long id) {
        Category category = findEntityById(id);
        if (productRepository.existsByCategoryId(id)) {
            throw new BusinessRuleException("Não é possível excluir uma categoria que possui produtos cadastrados.");
        }
        categoryRepository.delete(category);
    }
}

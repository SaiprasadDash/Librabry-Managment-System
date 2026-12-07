package com.library.management.service;

import com.library.management.entity.Book;
import com.library.management.repository.BookRepository;
import java.util.List;

public class test {
    private final BookRepository bookRepository;

    test(BookRepository bookRepository) {
        this.bookRepository = bookRepository;
    }

    public List<Book> getAllBooks() {
        return bookRepository.findAll();
    }
}

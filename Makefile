# Makefile for Podcast Player

.PHONY: help install validate lint dev test clean

## Default target
help:
	@echo "Available commands:"
	@echo "  make install    - Install dev dependencies (html-validate, Playwright)"
	@echo "  make validate   - Validate HTML with html-validate"
	@echo "  make lint       - Run linting checks"
	@echo "  make dev        - Start local development server"
	@echo "  make test       - Run full test suite (validate + episode + XML checks)"
	@echo "  make clean      - Remove generated files"

## Install dev dependencies (not required to run the site)
install:
	npm install

## Validate HTML
validate:
	npx html-validate index.html about.html 404.html \
	  about/index.html episodes/index.html

## Run linting
lint: validate

## Start development server
dev:
	python3 -m http.server 8000

## Run tests (HTML validation, episode-data validation, XML validation, validator unit tests)
test:
	npm test

## Clean generated files
clean:
	rm -rf node_modules/
	rm -rf out/
	find . -name "*.log" -delete

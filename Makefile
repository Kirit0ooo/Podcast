# Makefile for Podcast Player

.PHONY: help install validate lint dev test clean

## Default target
help:
	@echo "Available commands:"
	@echo "  make install    - Install dependencies"
	@echo "  make validate   - Validate HTML with html-validate"
	@echo "  make lint       - Run linting checks"
	@echo "  make dev        - Start local development server"
	@echo "  make test       - Run full test suite (validate + episode checks)"
	@echo "  make clean      - Remove generated files"

## Install dependencies
install:
	npm install

## Validate HTML
validate:
	npx html-validate index.html about.html

## Run linting
lint: validate

## Start development server
dev:
	python3 -m http.server 8000

## Run tests (HTML validation, episode-data validation, validator unit tests)
test:
	npm test

## Clean generated files
clean:
	rm -rf node_modules/
	rm -rf out/
	find . -name "*.log" -delete
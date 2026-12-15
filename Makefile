all: .env
	docker compose up --build

.env:
	cp .env.example .env

down:
	docker compose down

.PHONY: all down

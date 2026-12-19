COMPOSE := docker compose

all: up

# Builds the images (npm runs inside them), starts everything and waits until it answers.
up: .env
	$(COMPOSE) up -d --build --wait
	@echo "Gotham Check: https://localhost:$$($(COMPOSE) port web 443 | cut -d: -f2)"

down: .env
	$(COMPOSE) down

stop: .env
	$(COMPOSE) stop

start: .env
	$(COMPOSE) start

logs: .env
	$(COMPOSE) logs -f

ps: .env
	$(COMPOSE) ps

# Test accounts alice and bob, password echecs123.
seed: .env
	$(COMPOSE) exec backend node src/db/seed.ts

# Removes containers and built images. The database is kept.
clean: .env
	$(COMPOSE) down --rmi local

# clean + every image and the data: accounts, games, avatars.
fclean: .env
	$(COMPOSE) down --rmi all --volumes

re: fclean
	$(MAKE) all

.env:
	cp .env.example .env

.PHONY: all up down stop start logs ps seed clean fclean re

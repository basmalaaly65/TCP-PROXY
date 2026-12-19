CC       := gcc
CFLAGS   := -std=c11 -O2 -Wall -Wextra -Werror -D_GNU_SOURCE -pthread
LDFLAGS  := -pthread -lm

CORE_SRC := src/ringbuf.c src/hdr_histogram.c src/anomaly.c src/ratelimit.c \
            src/balancer.c src/metrics.c src/metrics_http.c src/proxy.c
CORE_OBJ := $(CORE_SRC:src/%.c=build/%.o)

PROXY_BIN := bin/tcp_proxy
TEST_ALG  := bin/test_algorithms
TEST_PRX  := bin/test_proxy
BENCH_BIN := bin/bench_proxy

.PHONY: all clean test bench run

all: $(PROXY_BIN) $(TEST_ALG) $(TEST_PRX) $(BENCH_BIN)

build/%.o: src/%.c
	@mkdir -p build
	$(CC) $(CFLAGS) -Isrc -c $< -o $@

$(PROXY_BIN): $(CORE_OBJ) src/main.c
	@mkdir -p bin
	$(CC) $(CFLAGS) -Isrc $(CORE_OBJ) src/main.c -o $@ $(LDFLAGS)

$(TEST_ALG): $(CORE_OBJ) tests/test_algorithms.c
	@mkdir -p bin
	$(CC) $(CFLAGS) -Isrc $(CORE_OBJ) tests/test_algorithms.c -o $@ $(LDFLAGS)

$(TEST_PRX): $(CORE_OBJ) tests/test_proxy.c
	@mkdir -p bin
	$(CC) $(CFLAGS) -Isrc $(CORE_OBJ) tests/test_proxy.c -o $@ $(LDFLAGS)

$(BENCH_BIN): $(CORE_OBJ) benchmarks/bench_proxy.c
	@mkdir -p bin
	$(CC) $(CFLAGS) -Isrc $(CORE_OBJ) benchmarks/bench_proxy.c -o $@ $(LDFLAGS)

test: $(TEST_ALG) $(TEST_PRX)
	./$(TEST_ALG)
	./$(TEST_PRX)

bench: $(BENCH_BIN)
	./$(BENCH_BIN)

clean:
	rm -rf build bin

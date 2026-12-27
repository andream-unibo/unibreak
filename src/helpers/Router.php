<?php

class Router
{
    private array $routes = [];

    public function get(string $pattern, callable $handler): void
    {
        $this->add('GET', $pattern, $handler);
    }

    public function post(string $pattern, callable $handler): void
    {
        $this->add('POST', $pattern, $handler);
    }

    public function patch(string $pattern, callable $handler): void
    {
        $this->add('PATCH', $pattern, $handler);
    }

    public function add(string $method, string $pattern, callable $handler): void
    {
        $this->routes[] = [
            'method' => strtoupper($method),
            'pattern' => '#^' . $pattern . '$#',
            'handler' => $handler
        ];
    }

    public function dispatch(string $method, string $resource): void
    {
        $allowedMethods = [];

        foreach ($this->routes as $route) {
            if (preg_match($route['pattern'], $resource, $matches)) {
                if ($route['method'] === $method) {
                    array_shift($matches);
                    $params = array_map(
                        fn($p) => ctype_digit($p) ? (int) $p : $p,
                        $matches
                    );
                    ($route['handler'])(...$params);
                    return;
                }
                $allowedMethods[] = $route['method'];
            }
        }

        if (!empty($allowedMethods)) {
            header('Allow: ' . implode(', ', array_unique($allowedMethods)));
            ResponseHelper::error('Metodo non consentito', 405);
            return;
        }

        ResponseHelper::error('Endpoint non trovato', 404);
    }
}

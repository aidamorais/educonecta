<?php
/**
 * EduConecta — Funções Helper Globais
 */

/**
 * Sanitizar input do utilizador
 */
function sanitize(string $input): string
{
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}

/**
 * Resposta JSON padronizada
 */
function jsonResponse(array $data, int $statusCode = 200): void
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Resposta de sucesso
 */
function jsonSuccess($data = null, string $message = 'Sucesso'): void
{
    jsonResponse([
        'success' => true,
        'message' => $message,
        'data'    => $data,
    ]);
}

/**
 * Resposta de erro
 */
function jsonError(string $message, int $code = 400, $errors = null): void
{
    $response = [
        'success' => false,
        'message' => $message,
    ];
    if ($errors !== null) {
        $response['errors'] = $errors;
    }
    jsonResponse($response, $code);
}

/**
 * Verificar se a requisição é POST
 */
function isPost(): bool
{
    return $_SERVER['REQUEST_METHOD'] === 'POST';
}

/**
 * Verificar se a requisição é GET
 */
function isGet(): bool
{
    return $_SERVER['REQUEST_METHOD'] === 'GET';
}

/**
 * Obter input POST sanitizado
 */
function input(string $key, $default = null)
{
    $value = $_POST[$key] ?? $default;
    return is_string($value) ? sanitize($value) : $value;
}

/**
 * Obter input GET sanitizado
 */
function query(string $key, $default = null)
{
    $value = $_GET[$key] ?? $default;
    return is_string($value) ? sanitize($value) : $value;
}

/**
 * Obter JSON body da requisição
 */
function jsonInput(): array
{
    $body = file_get_contents('php://input');
    $data = json_decode($body, true);
    return is_array($data) ? $data : [];
}

/**
 * Redirecionar
 */
function redirect(string $url): void
{
    header("Location: $url");
    exit;
}

/**
 * Formatar data relativa ("Há X minutos", "Ontem", etc.)
 */
function tempoRelativo(string $datetime): string
{
    $now  = new DateTime();
    $date = new DateTime($datetime);
    $diff = $now->diff($date);

    if ($diff->days === 0) {
        if ($diff->h === 0) {
            if ($diff->i === 0) return 'Agora';
            return "Há {$diff->i} minuto" . ($diff->i > 1 ? 's' : '');
        }
        return "Há {$diff->h} hora" . ($diff->h > 1 ? 's' : '');
    }

    if ($diff->days === 1) return 'Ontem';
    if ($diff->days < 7)  return "Há {$diff->days} dias";

    return $date->format('d/m/Y');
}

/**
 * Formatar hora (HH:MM)
 */
function formatarHora(string $datetime): string
{
    return (new DateTime($datetime))->format('H:i');
}

/**
 * Gerar URL de avatar (ui-avatars.com fallback)
 */
function avatarUrl(?string $avatar, string $nome, string $bg = '6366f1'): string
{
    if ($avatar && file_exists(ROOT_PATH . ltrim($avatar, '/'))) {
        // Garantir que o caminho inclui /PROJECTOEDU para o browser encontrar o ficheiro
        if (strpos($avatar, '/uploads/') === 0) {
            return '/PROJECTOEDU' . $avatar;
        }
        return $avatar;
    }
    $name = urlencode($nome);
    return "https://ui-avatars.com/api/?name={$name}&background={$bg}&color=fff&size=100";
}

/**
 * Verificar se é requisição AJAX
 */
function isAjax(): bool
{
    return !empty($_SERVER['HTTP_X_REQUESTED_WITH'])
        && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest';
}

/**
 * Log personalizado
 */
function appLog(string $message, string $level = 'INFO'): void
{
    $logDir = ROOT_PATH . 'logs';
    if (!is_dir($logDir)) {
        mkdir($logDir, 0755, true);
    }
    $date = date('Y-m-d H:i:s');
    $line = "[$date] [$level] $message" . PHP_EOL;
    file_put_contents($logDir . '/app.log', $line, FILE_APPEND | LOCK_EX);
}

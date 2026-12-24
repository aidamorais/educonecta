<?php
/**
 * EduConecta — Sistema de Upload Seguro
 */
require_once __DIR__ . '/../config/app.php';

/**
 * Upload de ficheiro genérico
 *
 * @param array  $file    Elemento de $_FILES
 * @param string $subdir  Subpasta dentro de uploads/
 * @return string|false   Caminho relativo ou false em caso de erro
 */
function uploadFile(array $file, string $subdir = 'geral'): string|false
{
    // Verificar se houve erro no upload
    if ($file['error'] !== UPLOAD_ERR_OK) {
        appLog("Upload error code: {$file['error']}", 'ERROR');
        return false;
    }

    // Verificar tamanho
    if ($file['size'] > MAX_UPLOAD_SIZE) {
        appLog("Upload too large: {$file['size']} bytes", 'WARNING');
        return false;
    }

    // Obter extensão e MIME
    $finfo    = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);

    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

    // Validar extensões perigosas
    $dangerousExtensions = ['php', 'phtml', 'phar', 'exe', 'bat', 'cmd', 'sh', 'js', 'html', 'htm'];
    if (in_array($ext, $dangerousExtensions)) {
        appLog("Dangerous extension blocked: {$ext}", 'WARNING');
        return false;
    }

    // Validar MIME type
    $allowedMimes = array_merge(ALLOWED_IMAGE_TYPES, ALLOWED_DOC_TYPES, [
        'text/plain',
    ]);
    if (!in_array($mimeType, $allowedMimes)) {
        appLog("Blocked MIME: {$mimeType}", 'WARNING');
        return false;
    }

    // Criar pasta de destino
    $uploadDir = UPLOADS_PATH . $subdir . DIRECTORY_SEPARATOR;
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    // Gerar nome único
    $newName = uniqid() . '_' . time() . '.' . $ext;
    $destPath = $uploadDir . $newName;

    // Mover ficheiro
    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        appLog("Failed to move uploaded file to: {$destPath}", 'ERROR');
        return false;
    }

    // Retornar caminho relativo (para guardar no BD)
    $relativePath = '/uploads/' . $subdir . '/' . $newName;
    appLog("Upload success: {$relativePath}");

    return $relativePath;
}

/**
 * Upload de imagem com validação extra
 */
function uploadImage(array $file, string $subdir = 'imagens'): string|false
{
    $finfo    = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);

    if (!in_array($mimeType, ALLOWED_IMAGE_TYPES)) {
        return false;
    }

    return uploadFile($file, $subdir);
}

/**
 * Apagar ficheiro de upload
 */
function deleteUpload(string $relativePath): bool
{
    $fullPath = ROOT_PATH . ltrim($relativePath, '/');
    if (file_exists($fullPath)) {
        return unlink($fullPath);
    }
    return false;
}

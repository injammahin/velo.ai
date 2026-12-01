<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class UploadController extends Controller
{
    private const MIME_TO_EXT = [
        'image/jpeg' => 'jpg',
        'image/jpg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];

    public function store(Request $request): JsonResponse
    {
        if (!$request->hasFile('file')) {
            return response()->json(['error' => 'Please select an image file to upload.'], 400);
        }

        $file = $request->file('file');
        if (!$file->isValid()) {
            return response()->json(['error' => 'Invalid uploaded file.'], 400);
        }

        $mime = $file->getMimeType();
        $ext = self::MIME_TO_EXT[$mime] ?? null;
        if (!$ext) {
            return response()->json(['error' => 'Only JPG, PNG, WebP, or GIF images are supported.'], 400);
        }

        if ($file->getSize() > 5 * 1024 * 1024) {
            return response()->json(['error' => 'Image is too large. Maximum size is 5 MB.'], 400);
        }

        $uploadDir = storage_path('app/public/uploads');
        File::ensureDirectoryExists($uploadDir);

        $filename = 'prod-' . round(microtime(true) * 1000) . '-' . strtolower(Str::random(5)) . '.' . $ext;
        $file->move($uploadDir, $filename);

        return response()->json([
            'url' => '/api/uploads/' . $filename,
        ], 201);
    }

    public function show(string $filename): BinaryFileResponse|JsonResponse
    {
        $safe = basename($filename);
        $path = storage_path('app/public/uploads/' . $safe);

        if (!File::exists($path)) {
            return response()->json(['error' => 'Image not found'], 404);
        }

        return response()->file($path, [
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    }
}

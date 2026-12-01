<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>{{ config('app.name', 'Laravel') }} 13</title>
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600,700" rel="stylesheet" />
        @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
            @vite(['resources/css/app.css', 'resources/js/app.js'])
        @endif
    </head>
    <body class="bg-[#FDFDFC] text-[#1b1b18] flex p-6 lg:p-8 items-center justify-center min-h-screen flex-col font-sans antialiased">
        <main class="max-w-2xl w-full bg-white border border-stone-200 rounded-2xl p-8 lg:p-10 shadow-sm">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-[#F53003] text-xs font-semibold mb-4">
                Laravel v{{ Illuminate\Foundation\Application::VERSION }} • PHP v{{ PHP_VERSION }}
            </div>
            <h1 class="text-2xl lg:text-3xl font-bold tracking-tight mb-3">
                Welcome to Laravel 13
            </h1>
            <p class="text-stone-600 text-sm lg:text-base leading-relaxed mb-6">
                Your fresh Laravel 13 skeleton is ready. Build APIs, AI-powered agents with the Laravel AI SDK, JSON:API resources, and full-stack web applications.
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <a href="https://laravel.com/docs/13.x" target="_blank" class="p-4 rounded-xl border border-stone-200 hover:border-[#F53003] transition">
                    <div class="font-semibold mb-1">Documentation →</div>
                    <div class="text-xs text-stone-500">Explore Laravel 13.x guides & API references.</div>
                </a>
                <a href="https://laracasts.com" target="_blank" class="p-4 rounded-xl border border-stone-200 hover:border-[#F53003] transition">
                    <div class="font-semibold mb-1">Laracasts →</div>
                    <div class="text-xs text-stone-500">Video tutorials on PHP 8.3+, Laravel, and testing.</div>
                </a>
            </div>
        </main>
    </body>
</html>
